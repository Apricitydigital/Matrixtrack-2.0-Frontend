const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
global.sessionStorage={getItem:()=>null};global.window=new EventTarget();
global.fetch=async()=>{throw Error('Unexpected network request: tests must remain offline');};
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const {matrixStore}=require('../src/services/store.ts'),api=require('../src/services/api.ts'),setup=require('../src/services/citySetup.ts');
const {AreasBeats}=require('../src/pages/cityadmin/AreasBeats.tsx'),{SurveyReport}=require('../src/pages/commissioner/SurveyReport.tsx');
const {Modal}=require('../src/components/common/Modal.tsx');
const city={id:'c',name:'Test City',enabledModules:['sweeping']};
const wards=[{id:'w',cityId:'c',zoneId:'z',name:'Ward 1'},{id:'w2',cityId:'c',zoneId:'z',name:'Ward 2'}];
const zones=[{id:'z',cityId:'c',name:'Zone 1'}];
const beats=Array.from({length:13},(_,i)=>({id:`b${i}`,cityId:'c',zoneId:'z',wardId:i<12?'w':'w2',areaId:'a',name:`Beat ${i}`,beatNumber:String(i),segments:[]}));
const user={id:'admin',role:'CITY_ADMIN',cityId:'c'};
function nodes(node,predicate){if(!node||typeof node!=='object')return [];return [...(predicate(node)?[node]:[]),...React.Children.toArray(node.props?.children).flatMap(child=>nodes(child,predicate))];}
const find=(tree,predicate)=>nodes(tree,predicate)[0];
const text=node=>!node? '':typeof node==='string'||typeof node==='number'?String(node):React.Children.toArray(node.props?.children).map(text).join('');
function harness(){
 const saved={useState:React.useState,useEffect:React.useEffect,useMemo:React.useMemo,useRef:React.useRef},slots=[];
 return {render(component,props){let index=0;React.useState=initial=>{const at=index++;if(!(at in slots))slots[at]=typeof initial==='function'?initial():initial;return [slots[at],next=>{slots[at]=typeof next==='function'?next(slots[at]):next;}];};React.useEffect=()=>{};React.useMemo=fn=>fn();React.useRef=value=>({current:value});try{return component(props);}finally{Object.assign(React,saved);}}};
}
function storeFixture(){
 const saved={getData:matrixStore.getData,getBeats:matrixStore.getBeats,refreshCollections:matrixStore.refreshCollections,currentUser:matrixStore.currentUser,writeApi:api.writeApi};
 matrixStore.currentUser=user;matrixStore.getData=()=>({areas:[{id:'a',cityId:'c',wardId:'w',name:'Market'}]});matrixStore.getBeats=()=>beats;
 let refreshes=0;matrixStore.refreshCollections=async()=>{refreshes++;};
 const writes=[];api.writeApi=async(path,method)=>{writes.push({path,method});return {success:true};};
 return {writes,get refreshes(){return refreshes;},close(){matrixStore.getData=saved.getData;matrixStore.getBeats=saved.getBeats;matrixStore.refreshCollections=saved.refreshCollections;matrixStore.currentUser=saved.currentUser;api.writeApi=saved.writeApi;}};
}
const pageProps={city,beats,zones,wards,users:[],currentUser:user,onOpenImport:()=>{},onRefresh:()=>{}};

test('collapsed ward group deletion previews every Beat including hidden matches, and cancel makes no writes',()=>{
 const f=storeFixture(),h=harness();try{
  let tree=h.render(AreasBeats,pageProps);
  find(tree,n=>n.props?.['aria-label']==='Search Beats').props.onChange({target:{value:'Beat 0'}});tree=h.render(AreasBeats,pageProps);
  const group=find(tree,n=>n.props?.['aria-label']==='Delete all 12 Beats in Zone 1, Ward 1');assert.ok(group);
  group.props.onClick();tree=h.render(AreasBeats,pageProps);const modal=find(tree,n=>n.type===Modal);
  assert.equal(modal.props.title,'Delete 12 Beats?');assert.match(text(modal),/including those hidden by filters/);
  assert.equal(nodes(modal,n=>n.type==='tbody')[0].props.children.length,12);assert.doesNotMatch(text(modal),/Beat 12/);assert.equal(f.writes.length,0);
  modal.props.onClose();tree=h.render(AreasBeats,pageProps);assert.equal(find(tree,n=>n.type===Modal),undefined);assert.equal(f.writes.length,0);
 }finally{f.close();}
});

test('single row delete uses confirmation and deletes only that Beat',async()=>{
 const f=storeFixture(),h=harness();try{
  let tree=h.render(AreasBeats,pageProps);find(tree,n=>n.type==='button'&&text(n)==='All Beats list').props.onClick();tree=h.render(AreasBeats,pageProps);
  find(tree,n=>n.props?.['aria-label']==='Delete Beat 0 in Market').props.onClick();tree=h.render(AreasBeats,pageProps);
  const modal=find(tree,n=>n.type===Modal);assert.equal(modal.props.title,'Delete 1 Beat?');assert.equal(f.writes.length,0);
  await find(modal,n=>n.type==='button'&&text(n)==='Delete 1 Beat').props.onClick();await new Promise(setImmediate);
  assert.deepEqual(f.writes,[{path:'/city/areas/b0',method:'DELETE'}]);assert.equal(find(h.render(AreasBeats,pageProps),n=>n.type===Modal),undefined);
 }finally{f.close();}
});

test('select all filtered spans pages and preserves selections when moving between views',async()=>{
 const f=storeFixture(),h=harness();try{
  let tree=h.render(AreasBeats,pageProps);find(tree,n=>n.props?.['aria-label']==='Select all filtered Beats').props.onChange({target:{checked:true}});
  tree=h.render(AreasBeats,pageProps);find(tree,n=>n.type==='button'&&text(n)==='All Beats list').props.onClick();tree=h.render(AreasBeats,pageProps);
  assert.equal(nodes(tree,n=>n.type==='tbody')[0].props.children.length,10);
  find(tree,n=>n.type==='button'&&text(n)==='Delete selected (13)').props.onClick();tree=h.render(AreasBeats,pageProps);
  const modal=find(tree,n=>n.type===Modal);assert.equal(modal.props.title,'Delete 13 Beats?');
  await find(modal,n=>n.type==='button'&&text(n)==='Delete 13 Beats').props.onClick();await new Promise(setImmediate);
  assert.equal(f.writes.length,13);assert.equal(new Set(f.writes.map(w=>w.path)).size,13);
 }finally{f.close();}
});

test('delete service rejects foreign-city IDs and unauthorized users before the first write; duplicates delete once',async()=>{
 const f=storeFixture();try{
  await assert.rejects(setup.deleteBeats('c',['b0','outside']),/outside this city/);assert.equal(f.writes.length,0);
  matrixStore.currentUser={...user,role:'QC'};await assert.rejects(setup.deleteBeats('c',['b0']),/City Admin/);assert.equal(f.writes.length,0);
  matrixStore.currentUser=user;assert.equal(await setup.deleteBeats('c',['b0','b0']),1);assert.equal(f.writes.length,1);
 }finally{f.close();}
});

test('partial deletion refreshes and reports exact completed IDs even when refresh fails',async()=>{
 const f=storeFixture();try{
  let calls=0;api.writeApi=async()=>{if(++calls===2)throw Error('Server unavailable');};matrixStore.refreshCollections=async()=>{throw Error('Refresh unavailable');};
  await assert.rejects(setup.deleteBeats('c',['b0','b1','b2']),e=>{assert.ok(e instanceof setup.BeatDeletionError);assert.deepEqual(e.deletedIds,['b0']);assert.match(e.message,/1 of 3 Beats deleted/);assert.match(e.message,/Server unavailable/);assert.match(e.message,/Refresh the page/);return true;});assert.equal(calls,2);
 }finally{f.close();}
});

test('partial UI failure retains only undeleted Beats for retry',async()=>{
 const f=storeFixture(),h=harness();try{
  let calls=0;api.writeApi=async(path,method)=>{f.writes.push({path,method});if(++calls===2)throw Error('Server unavailable');return {success:true};};
  let tree=h.render(AreasBeats,pageProps);find(tree,n=>n.props?.['aria-label']==='Select all filtered Beats').props.onChange({target:{checked:true}});tree=h.render(AreasBeats,pageProps);
  find(tree,n=>n.type==='button'&&text(n)==='Delete selected (13)').props.onClick();tree=h.render(AreasBeats,pageProps);
  await find(find(tree,n=>n.type===Modal),n=>n.type==='button'&&text(n)==='Delete 13 Beats').props.onClick();await new Promise(setImmediate);tree=h.render(AreasBeats,pageProps);
  const modal=find(tree,n=>n.type===Modal);assert.equal(modal.props.title,'Delete 12 Beats?');assert.match(text(modal),/1 of 13 Beats deleted/);assert.ok(!nodes(modal,n=>n.type==='tbody')[0].props.children.some(row=>text(row).startsWith('Beat 0Zone')));
  await find(modal,n=>n.type==='button'&&text(n)==='Delete 12 Beats').props.onClick();await new Promise(setImmediate);
  assert.equal(f.writes.filter(write=>write.path==='/city/areas/b0').length,1);assert.equal(find(h.render(AreasBeats,pageProps),n=>n.type===Modal),undefined);
 }finally{f.close();}
});

const surveyProps={city,wards,users:[],assets:[{id:'b',module:'sweeping',wardId:'w',zoneId:'z',name:'Beat 1'}],reports:[],from:'2026-12-01',to:'2026-12-01',inventoryAvailable:true,failedModules:['sweeping'],loading:false};
test('failed survey module shows unavailable figures and carries warning into printable preview and SI report',()=>{
 const h=harness();let tree=h.render(SurveyReport,surveyProps);
 assert.match(text(tree),/People surveyedN\/A/);assert.doesNotMatch(text(tree),/No wards have submitted|No survey submitted/);
 find(tree,n=>n.type==='button'&&text(n)==='View report').props.onClick();tree=h.render(SurveyReport,surveyProps);
 const preview=find(tree,n=>n.props?.className==='survey-report-modal__body');assert.match(text(preview),/Survey records are incomplete/);assert.doesNotMatch(text(preview),/No survey submitted/);
 const si=find(tree,n=>n.type?.name==='SiSurveyReportModal');const siTree=harness().render(si.type,{...si.props,open:true});assert.match(text(siTree),/SI survey records are incomplete/);assert.doesNotMatch(text(siTree),/Total reports|No survey reports are available/);
});

test('successfully loaded empty surveys still distinguish confirmed no submissions',()=>{
 const html=renderToStaticMarkup(React.createElement(SurveyReport,{...surveyProps,failedModules:[]}));
 assert.match(html,/No wards have submitted a survey/);assert.match(html,/No survey submitted/);assert.match(html,/People surveyed[^]*?<strong>0<\/strong>/);
});

test('City Admin requests full coverage and SI export keeps distinct reviewers, remarks and payload review times',()=>{
 const coverage=require('../src/services/useInspectionCoverage.ts'),{wardInspectionRows}=require('../src/services/wardInspections.ts');
 const saved=coverage.useInspectionCoverage,savedRange=matrixStore.getDateRange;let args;
 const visits=['SI One','SI Two'].map((name,i)=>({id:`sweeping:r${i}`,module:'sweeping',assetId:'b',zoneId:'z',wardId:'w',status:'APPROVED',submittedAt:'2026-12-01T04:00:00Z',raw:{id:`r${i}`,cityId:'c',status:'APPROVED',qcDecision:'APPROVED',payload:{reviewedByQc:{id:`qc${i}`,name},qcReviewedAt:'2026-12-01T05:30:00Z',qcRemarks:`Checked by ${name}`}}}));
 const data={assets:surveyProps.assets,visits,inventoryAvailable:true,failedModules:[],errors:[],modules:['sweeping']};
 coverage.useInspectionCoverage=(...values)=>{args=values;return {data,loading:false};};matrixStore.getDateRange=()=>({from:'2026-12-01',to:'2026-12-01'});
 try{
  const {CommissionerWorkspace}=require('../src/pages/commissioner/CommissionerWorkspace.tsx');harness().render(CommissionerWorkspace,{city,wards,zones,users:[],reports:[],role:'CITY_ADMIN',onSelectReport:()=>{}});assert.equal(args[4],true);assert.notEqual(args[5],true);
  const reports=wardInspectionRows(data,'c',undefined,zones,wards),tree=harness().render(SurveyReport,{...surveyProps,reports,failedModules:[]});
  const si=find(tree,n=>n.type?.name==='SiSurveyReportModal');const siTree=harness().render(si.type,{...si.props,open:true});const html=renderToStaticMarkup(siTree);
  assert.match(html,/SI One/);assert.match(html,/SI Two/);assert.match(html,/Checked by SI One/);assert.match(html,/Checked by SI Two/);assert.match(html,/11:00/);assert.doesNotMatch(html,/SI name unavailable/);
 }finally{coverage.useInspectionCoverage=saved;matrixStore.getDateRange=savedRange;}
});
