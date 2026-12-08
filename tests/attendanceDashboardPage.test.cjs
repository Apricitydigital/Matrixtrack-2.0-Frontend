const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript'),React=require('react');
function compile(file,mocks){
 const exports={};
 const code=ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src',file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText;
 vm.runInNewContext(code,{exports,require:id=>{if(id in mocks)return mocks[id];throw Error(`Unexpected dependency: ${id}`);},URLSearchParams,AbortController,setTimeout,clearTimeout});
 return exports;
}
function nodes(tree){return !tree||typeof tree!=='object'?[]:[tree,...React.Children.toArray(tree.props?.children).flatMap(nodes)];}
const {attendanceDashboardQuery,withAttendanceAverages}=compile('services/attendanceDashboard.ts',{});
test('pagination retains analytics and a changed status gets fresh baseline received dates',async()=>{
 const states=[],refs=[],effects=[],jobs=[],calls=[];let si=0,ri=0,ei=0;
 const hooks={...React,
  useState:initial=>{const i=si++;if(!(i in states))states[i]=typeof initial==='function'?initial():initial;return [states[i],value=>{states[i]=typeof value==='function'?value(states[i]):value;}];},
  useRef:initial=>{const i=ri++;return refs[i]||=( {current:initial} );},
  useMemo:fn=>fn(),
  useEffect:(fn,deps)=>{const i=ei++,old=effects[i];if(!old||deps.some((d,j)=>d!==old.deps[j]))jobs.push(()=>{old?.cleanup?.();effects[i]={deps,cleanup:fn()};});},
 };
 const period={ready:true,error:'',from:'2026-10-22',to:'2026-11-28',setRange:()=>{}};
 const Pagination=()=>null,AttendanceInsights=()=>null;
 const api=async url=>{
  const q=new URL(url,'http://localhost').searchParams;calls.push(q);
  if(q.get('view')==='page')return {records:[{id:'page-two'}],pagination:{page:2,total:12,totalPages:2}};
  if(q.get('view')==='dates')return {dailyTrend:[{total:10,present:5},{total:2,present:2}]};
  if(q.get('status'))return {summary:{totalRecords:1,present:1},dailyTrend:[{total:1,present:1}],records:[],pagination:{total:1}};
  return {summary:{totalRecords:12,present:7},dailyTrend:[{total:10,present:5},{total:2,present:2}],records:[{id:'page-one'}],pagination:{total:12,totalPages:2}};
 };
 const {CommissionerAttendance}=compile('pages/commissioner/CommissionerAttendance.tsx',{
  react:hooks,'../../services/wardFocusPreset':{FOCUS_SCOPE:'focus',wardFocusPreset:()=>null,matchesZoneChoice:()=>true},'lucide-react':{},
  '../../services/api':{api},'../../services/attendanceDashboard':{attendanceDashboardQuery,withAttendanceAverages},
  '../../components/common/ReceivedDateCalendar':{ReceivedDateCalendar:()=>null,useReceivedPeriod:()=>period},
  '../../services/store':{matrixStore:{loadRevision:0,currentUser:null,getDateRange:()=>({from:period.from,to:period.to})}},'../../components/common/Pagination':{Pagination},
  '../../components/common/Badge':{StatusBadge:()=>null},'../../services/csv':{},'../../services/print':{},
  './AttendanceInsights':{AttendanceInsights},'../../components/common/FilterPopover':{useFilterDismiss:()=>{}},'./RegisteredAttendance':{},
 });
 const props={city:{id:'city',name:'Ujjain'},zones:[],wards:[]};
 const overview=nodes(CommissionerAttendance(props)).find(n=>n.type?.name==='AttendanceOverview');
 states.length=0;
 function render(){si=ri=ei=0;const tree=overview.type(overview.props);while(jobs.length)jobs.shift()();return tree;}
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 try{
  render();await flush();let tree=render();
  assert.equal(calls.length,1);assert.equal(nodes(tree).find(n=>n.type===AttendanceInsights).props.data.summary.dailyAverages.present,3.5);
  const presentCard=nodes(tree).find(n=>n.type==='button'&&nodes(n).some(child=>child.type==='span'&&React.Children.toArray(child.props.children).includes('Average present / day')));
  assert.equal(nodes(presentCard).find(n=>n.type==='strong').props.children,'4');
  nodes(tree).find(n=>n.type===Pagination).props.onPage(2);
  render();await flush();tree=render();
  assert.equal(calls.length,2);assert.equal(calls[1].get('view'),'page');assert.equal(calls[1].get('page'),'2');
  const data=nodes(tree).find(n=>n.type===AttendanceInsights).props.data;
  assert.equal(data.summary.dailyAverages.present,3.5);assert.equal(data.records[0].id,'page-two');
  nodes(tree).find(n=>n.props?.['aria-label']==='Attendance statuses').props.onChange({target:{value:'PRESENT'}});
  render();await flush();tree=render();
  assert.equal(calls.length,4);assert.equal(calls[2].get('view'),null);assert.equal(calls[2].get('status'),'PRESENT');
  assert.equal(calls[3].get('view'),'dates');assert.equal(calls[3].get('status'),null);
  assert.equal(nodes(tree).find(n=>n.type===AttendanceInsights).props.data.summary.dailyAverages.present,0.5);
 }finally{effects.forEach(effect=>effect?.cleanup?.());}
});
