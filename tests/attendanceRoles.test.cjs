const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
global.sessionStorage={getItem:()=>null};global.window=new EventTarget();
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const {attendanceDashboardQuery,attendanceSummaryForQuery}=require('../src/services/attendanceDashboard.ts');
const {emptyCoverage}=require('../src/services/inspectionCoverage.ts');
const {commissionerReportData}=require('../src/services/commissionerReportData.ts');
const {cityReportModel,cityReportDocument}=require('../src/services/reportDocuments.ts');
const {answerInsight}=require('../src/services/commissionerAssistant.ts');
const city={id:'city',name:'Test City',enabledModules:[],enabledProducts:[]},from='2026-11-01',to='2026-11-07';
const payload={summary:{totalRecords:300,present:230,absent:70,attendanceRate:230/300*100},dailyTrend:[{date:from,total:100,present:90},{date:to,total:200,present:140}]};
const summary=attendanceSummaryForQuery(payload,attendanceDashboardQuery({cityId:city.id,from,to}));

test('report facts, PDF and assistant match the attendance page daily mean, not period rate',()=>{
 const coverage=emptyCoverage();
 const input={city,from,to,zones:[],wards:[],users:[],personnelComplete:true,coverage,pulse:{pending:0,errors:{},attendance:summary}};
 const report=commissionerReportData(input);
 assert.equal(report.facts.find(f=>f.id==='attendanceRate').value,80);
 assert.equal(report.facts.find(f=>f.id==='attendancePresentPerDay').value,115);
 const model=cityReportModel({...input,report});
 assert.equal(model.attendance.rate,80);assert.equal(model.attendance.present,115);
 const doc=cityReportDocument(model,{city:city.name,from,to,generated:to,scope:'All zones',role:'Commissioner',brand:'MatrixTrack'});
 assert.match(doc,/Average daily attendance/);assert.match(doc,/80%/);assert.match(doc,/115 present\/day/);
 const answer=answerInsight('Attendance',input).text;
 assert.match(answer,/Average daily attendance rate: 80%/);assert.match(answer,/Average present per received day: 115/);assert.match(answer,/Received attendance dates: 2/);
});

test('multi-zone reports accept matching attendance scope and withhold city-wide figures',()=>{
 const scoped=attendanceSummaryForQuery(payload,attendanceDashboardQuery({cityId:city.id,from,to,filters:{zoneId:'z1,z2'}}));
 const input={city,from,to,zones:[],wards:[],users:[],personnelComplete:true,selectedZoneIds:['z1','z2'],coverage:emptyCoverage(),pulse:{pending:0,errors:{},attendance:scoped}};
 assert.equal(commissionerReportData(input).facts.find(f=>f.id==='attendanceRate').value,80);
 assert.equal(commissionerReportData({...input,pulse:{...input.pulse,attendance:summary}}).facts.find(f=>f.id==='attendanceRate').value,null);
});

test('City Admin and Super Admin operational summaries normalize the same received-date data',async()=>{
 const api=require('../src/services/api.ts'),coverage=require('../src/services/useInspectionCoverage.ts'),{matrixStore}=require('../src/services/store.ts');
 const {AdminOperationsSummary}=require('../src/pages/cityadmin/AdminOperationsSummary.tsx');
 const saved={api:api.api,coverage:coverage.useInspectionCoverage,range:matrixStore.getDateRange,user:matrixStore.currentUser};
 const original={useState:React.useState,useEffect:React.useEffect};
 try{
  matrixStore.getDateRange=()=>({from,to});coverage.useInspectionCoverage=()=>({data:emptyCoverage(),loading:false});
  for(const role of ['CITY_ADMIN','HMS_SUPER_ADMIN']){
   matrixStore.currentUser={id:'actor',role,cityId:city.id};
   const states=[],effects=[],jobs=[],paths=[];let si=0,ei=0;
   api.api=async url=>{paths.push(url);return url.includes('/attendance/')?payload:{};};
   function render(){si=ei=0;React.useState=initial=>{const i=si++;if(!(i in states))states[i]=typeof initial==='function'?initial():initial;return [states[i],v=>{states[i]=typeof v==='function'?v(states[i]):v;}];};React.useEffect=(fn,deps)=>{const i=ei++,old=effects[i];if(!old||deps.some((d,j)=>d!==old.deps[j]))jobs.push(()=>{old?.cleanup?.();effects[i]={deps,cleanup:fn()};});};let tree;try{tree=AdminOperationsSummary({city,users:[],onNavigate:()=>{}});}finally{Object.assign(React,original);}while(jobs.length)jobs.shift()();return tree;}
   render();await new Promise(resolve=>setImmediate(resolve));
   const html=renderToStaticMarkup(render());assert.match(html,/>80%</,role);assert.doesNotMatch(html,/>76\.7%</,role);
   const q=new URL(paths.find(p=>p.includes('/attendance/')),'http://localhost').searchParams;
   assert.equal(q.get('from'),from);assert.equal(q.get('to'),to);assert.equal(q.get('pageSize'),'10');
   effects.forEach(e=>e?.cleanup?.());
  }
 }finally{api.api=saved.api;coverage.useInspectionCoverage=saved.coverage;matrixStore.getDateRange=saved.range;matrixStore.currentUser=saved.user;Object.assign(React,original);}
});

test('Daroga, SI and IEC use two personal records within seven selected days',()=>{
 const {darogaAttendance}=require('../src/services/darogaBreakdown.ts'),{siPerformance}=require('../src/services/siPerformance.ts'),{iecPerformance}=require('../src/services/iecPerformance.ts');
 const att=darogaAttendance({id:'user',name:'Officer'},[],[{matrixTrackUserId:'user',totalDays:2,presentDays:1,absentDays:1}],{from,to});
 assert.equal(att.score,50);assert.equal(att.selectedDays,7);assert.equal(att.missingDays,5);
 assert.equal(siPerformance({},att).attendance,50);assert.equal(iecPerformance({},att).attendance,50);
});

test('audit pagination replaces existing page parameters and preserves selected geography',async()=>{
 const api=require('../src/services/api.ts'),original=api.api,seen=[];
 try{
  api.api=async path=>{const q=new URL(path,'http://localhost').searchParams;seen.push(q);return {records:[{id:`row-${q.get('page')}`}],pagination:{total:2,totalPages:2}};};
  const {allAuditPages}=require('../src/services/commissionerAuditExport.ts');
  const rows=await allAuditPages('/city/attendance/dashboard?page=1&pageSize=10&zoneId=z1,z2&wardId=w1&view=records','records',new AbortController().signal);
  assert.equal(rows.length,2);
  assert.deepEqual(seen.map(q=>q.getAll('page')),[['1'],['2']]);
  for(const q of seen){assert.deepEqual(q.getAll('pageSize'),['1000']);assert.equal(q.get('zoneId'),'z1,z2');assert.equal(q.get('wardId'),'w1');}
 }finally{api.api=original;}
});
