const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
const {attendanceDashboardQuery,withAttendanceAverages,attendanceSummaryForQuery,attendanceMatchesScope}=require('../src/services/attendanceDashboard.ts');
test('scoped attendance provenance prevents reports from reusing another city, range or geography',()=>{
 const q=attendanceDashboardQuery({cityId:'city',from:'2026-11-01',to:'2026-11-07',filters:{zoneId:'z1,z2',wardId:'w1,w2'}});
 const summary=attendanceSummaryForQuery({summary:{totalRecords:2,present:1},dailyTrend:[{total:1,present:1},{total:1,present:0}]},q);
 assert.equal(summary.dailyAttendanceRate,50);
 assert.equal(attendanceMatchesScope(summary,'city','2026-11-01','2026-11-07',['z2','z1'],['w2','w1']),true);
 for(const [city,from,zones] of [['other','2026-11-01',['z1','z2']],['city','2026-11-02',['z1','z2']],['city','2026-11-01',['z1']]])assert.equal(attendanceMatchesScope(summary,city,from,'2026-11-07',zones,['w1','w2']),false);
});
test('overview and attendance use the same request/cache identity for the same scope',()=>{
 const scope={cityId:'city',from:'2026-10-22',to:'2026-11-28'};
 const overview=attendanceDashboardQuery({...scope,filters:{zoneId:'z1,z2',wardId:'w1,w2'}});
 const register=attendanceDashboardQuery({...scope,page:1,pageSize:10,filters:{zoneId:'z2,z1',wardId:'w2,w1',status:'',search:'',checkoutState:''}});
 assert.equal(overview.toString(),register.toString());
});
test('a seven-day selection with only two received dates divides by two',()=>{
 // Selection: 1–7 November. No uploads on the other five dates.
 const d=withAttendanceAverages({summary:{totalRecords:300,present:230,absent:70},dailyTrend:[
  {date:'2026-11-01',total:100,present:90},
  {date:'2026-11-07',total:200,present:140},
 ]});
 assert.equal(d.summary.recordedDays,2);
 assert.equal(d.summary.dailyAverages.present,115);
 assert.equal(d.summary.dailyAverages.absent,35);
 assert.equal(d.summary.dailyAttendanceRate,80); // (90% + 70%) / 2
});
test('one received day preserves counts and the screenshot percentage',()=>{
 const d=withAttendanceAverages({summary:{totalRecords:467,present:371,absent:96},dailyTrend:[{date:'2026-11-26',total:467,present:371}]});
 assert.equal(d.summary.recordedDays,1);assert.equal(d.summary.dailyAverages.present,371);
 assert.equal(d.summary.dailyAttendanceRate.toFixed(1),'79.4');
});
test('legacy production summary gets daily averages from received dates, with unequal rosters',()=>{
 const original={summary:{totalRecords:12,present:7,absent:5,checkedOut:3,openCheckIns:4,noPunch:5},dailyTrend:[{date:'2026-10-22',total:10,present:5},{date:'2026-11-26',total:2,present:2}]};
 const d=withAttendanceAverages(original);
 assert.equal(d.summary.recordedDays,2);assert.equal(d.summary.dailyAttendanceRate,75);
 assert.equal(d.summary.dailyAverages.present,3.5);assert.equal(d.summary.dailyAverages.absent,2.5);
 assert.equal(d.summary.dailyAverages.checkedOut,1.5);assert.equal(d.summary.totalRecords,12);
 assert.equal(original.summary.dailyAverages,undefined);
});
test('filtered production records use baseline received dates including zero-match dates',()=>{
 const d=withAttendanceAverages({summary:{totalRecords:1,present:1},dailyTrend:[{total:1,present:1}]},{dailyTrend:[{total:10,present:0},{total:2,present:1}]});
 assert.equal(d.summary.recordedDays,2);assert.equal(d.summary.dailyAttendanceRate,25);assert.equal(d.summary.dailyAverages.present,0.5);
});
test('empty selections stay unassessed and new backend fields are preserved',()=>{
 const empty=withAttendanceAverages({summary:{totalRecords:0},dailyTrend:[]});
 assert.equal(empty.summary.dailyAttendanceRate,null);assert.equal(empty.summary.recordedDays,0);assert.equal(empty.summary.dailyAverages.present,null);
 const modern={summary:{recordedDays:3,dailyAverages:{present:2}}};assert.equal(withAttendanceAverages(modern),modern);
 assert.equal(withAttendanceAverages(null),null);
});
