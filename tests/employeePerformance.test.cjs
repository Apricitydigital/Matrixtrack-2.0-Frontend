const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
function compile(file,mocks={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src',file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText,{exports,require:id=>{if(id in mocks)return mocks[id];throw Error('Unexpected import '+id);}});return exports;}
const service=compile('services/employeePerformance.ts'),{selectEmployeeRows,employeeSummary,employeeExportRows,emptyEmployeeFilters}=service;
const {summarizeWardEmployeeBeats,scopedWardEmployeeBeats}=compile('services/wardEmployeeBeats.ts');

test('ULB shows ward totals and scoped beat counts in one employee register with attendance and reports',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
 const day='2026-12-01',data={days:1,from:day,to:day,today:day,receivedDates:[],geography:[{id:'w',name:'Ward 1',level:'WARD'}],employees:[employee('A',{beatCount:5}),employee('Outside',{wardIds:['other']}),employee('Assigned here',{wardIds:['other']})]};
 const scope={total:5,assigned:3,pending:2,counts:new Map([['A',2],['Assigned here',1]])};
 const countModule=compile('components/common/WardBeatSummary.tsx',{react:React,'../../services/api':{},'../../services/wardEmployeeBeats':{summarizeWardEmployeeBeats,scopedWardEmployeeBeats}});
 const {EmployeePerformance:Page}=compile('pages/EmployeePerformance.tsx',{
  react:{...React,useState:initial=>React.useState(initial?.sort==='name'?{...initial,ward:'w'}:initial?.key===''?{key:JSON.stringify(['a',day,day,0,0]),data}:initial)},
  'lucide-react':require('lucide-react'),'../services/api':{},'../services/store':{matrixStore:{loadRevision:0,getDateRange:()=>({from:day,to:day})}},
  '../services/csv':{},'../components/common/Drawer':{Drawer:()=>null},'../services/employeePerformance':service,
  '../services/inspectionCoverage':{},'../services/inspectionStatus':{},'../styles/employee-performance.css':{},
  '../components/common/Pagination':{usePagination:rows=>({rows,total:rows.length}),Pagination:()=>null},
  '../components/common/WardBeatSummary':{...countModule,useWardBeatRegister:()=>({scope})},
 });
 const markup=renderToStaticMarkup(React.createElement(Page,{city:{id:'a',name:'Ujjain'},showWardBeats:true,onSelectReport:()=>{}}));
 assert.equal((markup.match(/<table\b/g)||[]).length,1);
 assert.match(markup,/Pending assignment<\/dt><dd>2<\/dd>/);
 assert.match(markup,/class="ep-number">2<\/strong>/);
 assert.match(markup,/Assigned here/);
 assert.doesNotMatch(markup,/Outside/);
 assert.match(markup,/<th>Daroga reports<\/th>/);
 assert.match(markup,/<th>Attendance<\/th>/);
});

test('ward totals count shared beats once and employee counts stay within each ward',()=>{
 const anu={id:'a',name:'Anu'}, ravi={id:'r',name:'Ravi'};
 const shared={id:'shared',wardId:'w2',employees:[anu,anu,ravi]};
 const wards=summarizeWardEmployeeBeats({filters:{wards:[{id:'w10',name:'Ward 10',zoneId:'b'},{id:'w2',name:'Ward 2',zoneId:'a'},{id:'w3',name:'Ward 3',zoneId:'a'}]},beats:[
  shared,shared,{id:'single',wardId:'w2',employees:[ravi]},{id:'pending',wardId:'w2',employees:[]},
  {id:'elsewhere',wardId:'w10',employees:[anu]},{id:'no-ward',employees:[]},
 ]});
 assert.deepEqual(Array.from(wards,ward=>[ward.name,ward.total,ward.assigned,ward.pending]),[
  ['Ward 2',3,2,1],['Ward 3',0,0,0],['Ward 10',1,1,0],['Ward not recorded',1,0,1],
 ]);
 assert.deepEqual(Array.from(wards[0].employees,employee=>[employee.name,employee.count]),[['Anu',1],['Ravi',2]]);
 assert.deepEqual(Array.from(wards[2].employees,employee=>[employee.name,employee.count]),[['Anu',1]]);
 const selected=scopedWardEmployeeBeats(wards,'a','w2');
 assert.deepEqual([selected.total,selected.assigned,selected.pending,selected.counts.get('a'),selected.counts.get('r')],[3,2,1,1,2]);
 assert.equal(scopedWardEmployeeBeats(wards,'b','').total,1);
 assert.equal(scopedWardEmployeeBeats(wards,'','').counts.get('a'),2);
});
const employee=(id,extra={})=>({userId:id,name:id,employeeId:id,zoneIds:['z'],wardIds:['w'],assignments:[],beatCount:1,totalMeters:600,allocation:'under',shortfallMeters:100,missingLengths:0,presentDays:2,absentDays:1,notFoundDays:0,noDataDays:1,reviewDays:0,otherDays:0,attendancePercent:66.7,lastPresentDate:'2026-12-02',todayState:'no_data',daily:[],...extra});
const rows=[employee('A'),employee('B',{totalMeters:900,allocation:'met',attendancePercent:100,todayState:'present',zoneIds:['z2']}),employee('C',{totalMeters:null,allocation:'missing_length',missingLengths:1,attendancePercent:null}),employee('D',{totalMeters:0,allocation:'unassigned',beatCount:0})];
test('allocation, geography, search and attendance filters combine and preserve full employee length',()=>{
 const filter={...emptyEmployeeFilters,zone:'z2',query:'b',allocation:'met',attendance:'today_present'};
 const result=selectEmployeeRows(rows,filter);assert.equal(result.length,1);assert.equal(result[0].userId,'B');assert.equal(result[0].totalMeters,900);
 assert.equal(selectEmployeeRows(rows,{...filter,ward:'other'}).length,0);
 assert.equal(selectEmployeeRows(rows,{...emptyEmployeeFilters,attendance:'gaps'}).length,4);
});
test('sorting puts missing length or attendance last in both directions',()=>{
 for(const sort of ['meters_asc','meters_desc','attendance_asc','attendance_desc'])assert.equal(selectEmployeeRows(rows,{...emptyEmployeeFilters,sort}).at(-1).userId,'C');
 assert.deepEqual(Array.from(selectEmployeeRows(rows,{...emptyEmployeeFilters,sort:'meters_desc'}),r=>r.userId),['B','A','D','C']);
});
test('summary separates below threshold, at threshold, unassigned and missing length',()=>{
 const summary=employeeSummary(rows);assert.equal(summary.total,4);assert.equal(summary.presentToday,1);assert.equal(summary.under,1);assert.equal(summary.met,1);assert.equal(summary.unassigned,1);assert.equal(summary.missing,1);
});
test('exports retain missing values and confirmed-day attendance; no absent days are invented',()=>{
 const result=employeeExportRows(rows);assert.equal(result[2][5],null);assert.equal(result[2][15],null);assert.equal(result[0][9],2);assert.equal(result[0][10],1);assert.equal(result[0][12],1);
});
test('all three dashboards grant and route to Employee Performance without bulk legacy datasets',()=>{
 const React=require('react'),icons=new Proxy({},{get:()=>()=>null});
 const {canAccessPage}=compile('components/layout/Sidebar.tsx',{react:React,'../common/BrandLogo':{},'../../services/cityAdminPagePreload':{},'../../services/ulbPagePreload':{},'../../services/presentation':{},'lucide-react':icons});
 const app=fs.readFileSync(path.join(__dirname,'../src/App.tsx'),'utf8'),workspace=fs.readFileSync(path.join(__dirname,'../src/services/workspace.ts'),'utf8');
 for(const [role,prefix] of [['CITY_ADMIN','ca'],['ULB_OFFICER','ulb'],['COMMISSIONER','comm']]){
  assert.equal(canAccessPage(role,prefix+'_employee_perf'),true);assert.ok(app.includes(prefix+'_employee_perf'));assert.ok(workspace.includes(prefix+'_employee_perf'));
 }
 assert.equal(canAccessPage('ULB_OFFICER','ca_employee_perf'),false);
});

test('benchmark evaluates each beat without rounding and preserves known shortfalls when another length is missing',()=>{
 const classify=service.classifyEmployeeBeats;
 const result=classify(employee('A',{assignments:[{meters:699.6},{meters:900},{meters:null}]}));
 assert.equal(result.allocation,'under');assert.equal(result.missingLengths,1);assert.ok(Math.abs(result.shortfallMeters-0.4)<1e-8);
 assert.equal(classify(employee('B',{assignments:[{meters:700},{meters:701}]})).allocation,'met');
 assert.equal(classify(employee('C',{assignments:[{meters:700},{meters:null}]})).allocation,'missing_length');
 assert.equal(classify(employee('D',{assignments:[]})).allocation,'unassigned');
});

test('selectSweepingBenchmark summarizes employee-wise and beat-level shortfall within selected geography',()=>{
 const summary=service.selectSweepingBenchmark([
  employee('A',{name:'Asha',assignments:[{id:'b1',name:'Beat 1',zoneId:'z1',wardId:'w1',zone:'Z1',ward:'W1',segmentCount:1,meters:450},{id:'b2',name:'Beat 2',zoneId:'z1',wardId:'w1',zone:'Z1',ward:'W1',segmentCount:1,meters:850}]}),
  employee('B',{name:'Bala',assignments:[{id:'b3',name:'Beat 3',zoneId:'z1',wardId:'w2',zone:'Z1',ward:'W2',segmentCount:1,meters:700}]}),
  employee('C',{name:'Chitra',assignments:[{id:'b4',name:'Beat 4',zoneId:'z2',wardId:'w3',zone:'Z2',ward:'W3',segmentCount:1,meters:300}]}),
  employee('D',{name:'Deepa',assignments:[{id:'b5',name:'Beat 5',zoneId:'z1',wardId:'w1',zone:'Z1',ward:'W1',segmentCount:1,meters:null}]}),
 ],{zoneIds:['z1'],threshold:700});
 assert.equal(summary.employeesInScope,3);
 assert.equal(summary.employeesBelow,1);
 assert.equal(summary.employeesMet,1);
 assert.equal(summary.employeesMissing,1);
 assert.equal(summary.missingLengthBeats,1);
 assert.equal(summary.belowBeats.length,1);
 assert.equal(summary.belowBeats[0].employee.name,'Asha');
 assert.equal(summary.belowBeats[0].shortfallMeters,250);
});

test('attachBeatReportsFromVisits maps Daroga sweeping reports per employee and respects shared beat ownership',()=>{
 const emp=employee('emp-1',{assignments:[
  {id:'b-shared',name:'Beat 33',code:null,wardId:'w1',zoneId:'z1',ward:'W1',zone:'Z1',segmentCount:1,meters:400},
  {id:'b-single',name:'Beat 29',code:null,wardId:'w1',zoneId:'z1',ward:'W1',zone:'Z1',segmentCount:1,meters:500},
  {id:'b-empty',name:'Beat 32',code:null,wardId:'w1',zoneId:'z1',ward:'W1',zone:'Z1',segmentCount:1,meters:300},
 ]});
 const result=service.attachBeatReportsFromVisits(emp,[
  {module:'sweeping',assetId:'b-shared',raw:{id:'rep-mine',beatId:'b-shared',status:'PENDING_QC',createdAt:'2026-12-07T08:00:00Z',createdBy:'Daroga One',assignedEmployees:[{id:'emp-1'}]}},
  {module:'sweeping',assetId:'b-shared',raw:{id:'rep-other',beatId:'b-shared',status:'QC_APPROVED',createdAt:'2026-12-07T09:00:00Z',createdBy:'Daroga One',assignedEmployees:[{id:'emp-2'}]}},
  {module:'sweeping',assetId:'b-shared',raw:{id:'rep-unassigned',beatId:'b-shared',status:'SUBMITTED',createdAt:'2026-12-07T10:00:00Z',createdBy:'Daroga One',assignedEmployees:[]}},
  {module:'sweeping',assetId:'b-single',raw:{id:'rep-legacy',beatId:'b-single',status:'QC_APPROVED',createdAt:'2026-12-06T07:00:00Z',createdBy:'Daroga Two',assignedEmployees:[]}},
 ],{'b-shared':2,'b-single':1});
 assert.deepEqual(Array.from(result.assignments[0].reports,r=>r.id),['rep-mine']);
 assert.equal(result.assignments[0].reports[0].submittedByName,'Daroga One');
 assert.deepEqual(Array.from(result.assignments[1].reports,r=>r.id),['rep-legacy']);
 assert.equal(result.assignments[2].reports.length,0);
});

test('selectEmployeeRows filters and sorts by submitted Daroga reports',()=>{
 const list=[
  employee('e1',{name:'E1',assignments:[{id:'b1',reports:[]}]}),
  employee('e2',{name:'E2',assignments:[{id:'b2',reports:[{id:'r1',status:'SUBMITTED',createdAt:'2026-12-08T03:00:00Z'}]}]}),
  employee('e3',{name:'E3',assignments:[{id:'b3',reports:[{id:'r2',status:'SUBMITTED',createdAt:'2026-12-08T03:00:00Z'},{id:'r3',status:'QC_APPROVED',createdAt:'2026-12-07T03:00:00Z'}]}]}),
 ];
 assert.deepEqual(Array.from(selectEmployeeRows(list,{...emptyEmployeeFilters,reports:'submitted'}),r=>r.userId),['e2','e3']);
 assert.deepEqual(Array.from(selectEmployeeRows(list,{...emptyEmployeeFilters,reports:'none'}),r=>r.userId),['e1']);
 assert.deepEqual(Array.from(selectEmployeeRows(list,{...emptyEmployeeFilters,sort:'reports_desc'}),r=>r.userId),['e3','e2','e1']);
});

test('employeeSummary computes daily average present and attendance rate across received sheet days',()=>{
 const list=[
  employee('e1',{name:'E1',presentDays:4,matchedDays:5,todayState:'no_data'}),
  employee('e2',{name:'E2',presentDays:3,matchedDays:5,todayState:'no_data'}),
  employee('e3',{name:'E3',presentDays:0,matchedDays:0,todayState:'no_data'}),
 ];
 const rangeSummary=employeeSummary(list,5);
 assert.equal(rangeSummary.presentToday,0);
 assert.equal(rangeSummary.avgPresentPerDay,1);
 assert.equal(rangeSummary.avgAttendanceRate,70);
 assert.equal(rangeSummary.presentEmployees,2);
 const noSheet=employeeSummary(list,0);
 assert.equal(noSheet.avgPresentPerDay,0);
 assert.deepEqual(Array.from(selectEmployeeRows(list,{...emptyEmployeeFilters,attendance:'present'}),r=>r.userId),['e1','e2']);
});
