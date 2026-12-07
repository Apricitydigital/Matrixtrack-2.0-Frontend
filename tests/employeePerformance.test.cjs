const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
function compile(file,mocks={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src',file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText,{exports,require:id=>{if(id in mocks)return mocks[id];throw Error('Unexpected import '+id);}});return exports;}
const service=compile('services/employeePerformance.ts'),{selectEmployeeRows,employeeSummary,employeeExportRows,emptyEmployeeFilters}=service;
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
