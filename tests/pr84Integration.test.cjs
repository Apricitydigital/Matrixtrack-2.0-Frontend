const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
global.sessionStorage={getItem:()=>null};global.window=new EventTarget();
const React=require('react'),{renderToStaticMarkup:render}=require('react-dom/server');
const {AttendanceDailyChart}=require('../src/components/analytics/AttendanceDailyChart.tsx');
const survey=require('../src/pages/commissioner/SurveyReport.tsx');
const city={id:'city',name:'City',enabledModules:['sweeping'],enabledProducts:[]},from='2026-11-01',to='2026-11-07';
const ward={id:'w1',zoneId:'z1',cityId:'city',name:'Ward 1'};
const asset={id:'beat1',module:'sweeping',wardId:'w1',zoneId:'z1',name:'Beat 1'};
const report={id:'sweeping:r1',cityId:'city',zoneId:'z1',wardId:'w1',moduleId:'sweeping',assetId:'beat1',inspectionDate:from,submittedAt:from+'T07:00:00Z',submittedByUserId:'officer',submittedByName:'Officer',status:'pending_review',reportNumber:'R1',assetName:'Beat 1',photos:[]};

test('PR daily chart distinguishes five missing dates from two received dates',()=>{
 const html=render(React.createElement(AttendanceDailyChart,{from,to,days:[{date:from,total:100,present:90,absent:10},{date:to,total:200,present:140,absent:60}]}));
 assert.equal((html.match(/class="attendance-day-chart__day"/g)||[]).length,7);
 assert.equal((html.match(/No received data"/g)||[]).length,5);
 assert.match(html,/90 present, 10 absent/);assert.match(html,/140 present, 60 absent/);
});

test('survey counts distinct assets and submitters within enabled city dates',()=>{
 const html=render(React.createElement(survey.SurveyReport,{city,wards:[ward],assets:[asset],reports:[report,{...report,id:'repeat'}, {...report,id:'foreign',cityId:'other',submittedByUserId:'foreign'}, {...report,id:'old',inspectionDate:'2026-10-01',submittedByUserId:'old'}, {...report,id:'disabled',moduleId:'toilets',submittedByUserId:'disabled'}],from,to,inventoryAvailable:true,failedModules:[],loading:false}));
 assert.match(html,/Surveyors submitting reports<\/span><strong>1<\/strong>/);
 assert.match(html,/Beats Surveyed:<\/b> 1/);assert.match(html,/Pending Beats:<\/b> 0/);
});

test('failed survey sources never assert complete submitter counts or no-survey wards',()=>{
 const html=render(React.createElement(survey.SurveyReport,{city,wards:[ward],assets:[asset],reports:[],from,to,inventoryAvailable:true,failedModules:['sweeping'],loading:false}));
 assert.match(html,/Surveyors submitting reports<\/span><strong>—<\/strong>/);
 assert.doesNotMatch(html,/<h3>No survey submitted<\/h3>/);
 assert.match(html,/could not load all reports/);
});

test('SI report respects explicit decisions over later workflow state and keeps SI remarks separate',()=>{
 const rows=[{...report,qcDecision:'verified_clean',status:'action_required'}, {...report,id:'r2',qcDecision:'incomplete_work',status:'approved'}, {...report,id:'r3',qcDecision:'escalated',status:'approved'}, {...report,id:'r4',escalationReason:'ULB remark'}];
 const data=survey.buildSiReviewData(rows,[ward],[{id:'sweeping'}]);
 assert.equal(data.total,4);assert.equal(data.accepted,1);assert.equal(data.rejected,1);assert.equal(data.pending,1);
 assert.equal(data.groups.reduce((sum,g)=>sum+g.other,0),1);
 assert.equal(data.details.find(d=>d.report.id==='r4').remarks,'');
});

test('City Admin survey receives matching geography/module/status filters and full review evidence',()=>{
 const coverage=require('../src/services/useInspectionCoverage.ts'),{matrixStore}=require('../src/services/store.ts');
 const {CommissionerWorkspace}=require('../src/pages/commissioner/CommissionerWorkspace.tsx');
 const saved={hook:coverage.useInspectionCoverage,range:matrixStore.getDateRange,collection:matrixStore.getCollection,survey:survey.SurveyReport};let captured;
 try{
  matrixStore.getDateRange=()=>({from,to});matrixStore.getCollection=()=>({status:'ready',loaded:0,total:0,hasMore:false});
  coverage.useInspectionCoverage=(...args)=>{assert.equal(args[4],true);assert.equal(args[5],false);return {loading:false,data:{assets:[asset,{...asset,id:'other',wardId:'w2',zoneId:'z2'}],visits:[{id:'sweeping:r1',module:'sweeping',assetId:'beat1',wardId:'w1',zoneId:'z1',status:'APPROVED',submittedAt:report.submittedAt,raw:{id:'r1',status:'APPROVED'}},{id:'sweeping:r2',module:'sweeping',assetId:'other',wardId:'w2',zoneId:'z2',status:'APPROVED',submittedAt:report.submittedAt,raw:{id:'r2'}},{id:'sweeping:draft',module:'sweeping',wardId:'w1',zoneId:'z1',status:'DRAFT',submittedAt:report.submittedAt,raw:{id:'draft'}}],inventoryAvailable:true,failedModules:[],errors:[],modules:['sweeping']}};};
  survey.SurveyReport=props=>{captured=props;return null;};
  render(React.createElement(CommissionerWorkspace,{city,zones:[{id:'z1',cityId:'city',name:'Zone 1'},{id:'z2',cityId:'city',name:'Zone 2'}],wards:[ward,{...ward,id:'w2',zoneId:'z2'}],reports:[],users:[],role:'CITY_ADMIN',initialFilters:{zoneIds:['z1'],wardIds:['w1'],moduleIds:['sweeping']},onSelectReport:()=>{}}));
  assert.deepEqual(captured.wards.map(w=>w.id),['w1']);assert.deepEqual(captured.assets.map(a=>a.id),['beat1']);assert.deepEqual(captured.reports.map(r=>r.id),['sweeping:r1']);
 }finally{coverage.useInspectionCoverage=saved.hook;matrixStore.getDateRange=saved.range;matrixStore.getCollection=saved.collection;survey.SurveyReport=saved.survey;}
});
