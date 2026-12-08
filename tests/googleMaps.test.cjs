const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
for(const extension of ['.ts','.tsx'])require.extensions[extension]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,filename);
function loader(){
 const scripts=[],events=[],window={dispatchEvent:event=>events.push(event.type)},document={createElement:()=>({remove(){this.removed=true;}}),querySelector:()=>({nonce:'test-nonce'}),head:{appendChild:script=>scripts.push(script)}};
 const module={exports:{}};const source=ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src/services/googleMaps.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(source,{module,exports:module.exports,process:{env:{}},window,document,URLSearchParams,Event,setTimeout,clearTimeout});return {...module.exports,scripts,events,window};
}
test('both map screens share one Google SDK request and inherit CSP nonce',async()=>{
 const f=loader(),a=f.loadGoogleMaps('test-key'),b=f.loadGoogleMaps('test-key');assert.equal(a,b);assert.equal(f.scripts.length,1);
 const url=new URL(f.scripts[0].src);assert.equal(url.origin,'https://maps.googleapis.com');assert.equal(url.searchParams.get('loading'),'async');assert.equal(url.searchParams.get('v'),'quarterly');assert.equal(f.scripts[0].nonce,'test-nonce');
 f.window.google={maps:{Map:function(){}}};f.window.matrixtrackGoogleMapsReady();assert.equal(await a,f.window.google.maps);await f.loadGoogleMaps('test-key');assert.equal(f.scripts.length,1);
});
test('missing key causes no external request; network failures allow another attempt',async()=>{
 const f=loader();await assert.rejects(f.loadGoogleMaps(''),/not configured/);assert.equal(f.scripts.length,0);
 const a=f.loadGoogleMaps('test-key'),rejection=assert.rejects(a,/could not load/);f.scripts[0].onerror();await rejection;assert.equal(f.scripts[0].removed,true);
 const b=f.loadGoogleMaps('test-key');assert.equal(f.scripts.length,2);f.window.google={maps:{Map:function(){}}};f.window.matrixtrackGoogleMapsReady();await b;
});

test('city map uses the available fallback without a key and keeps Google Maps when configured',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{CityMap}=require('../src/components/map/CityMap.tsx');
 const saved=process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
 try{
  delete process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const fallback=renderToStaticMarkup(React.createElement(CityMap,{assets:[],onSelect(){}}));
  assert.match(fallback,/City map with beat routes and module locations/);assert.match(fallback,/Opening map/);assert.doesNotMatch(fallback,/not configured|Opening Google Maps/);
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY='test-key';
  const configured=renderToStaticMarkup(React.createElement(CityMap,{assets:[],onSelect(){}}));
  assert.match(configured,/Google city map/);assert.match(configured,/Opening Google Maps/);
 }finally{if(saved===undefined)delete process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;else process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=saved;}
});
test('Google authorization errors reach the screen before and after loading',async()=>{
 const f=loader(),a=f.loadGoogleMaps('test-key'),rejection=assert.rejects(a,/authorized/);f.window.gm_authFailure();await rejection;assert.equal(f.events.length,1);
 const b=f.loadGoogleMaps('test-key');f.window.google={maps:{Map:function(){}}};f.window.matrixtrackGoogleMapsReady();await b;f.window.gm_authFailure();assert.equal(f.events.length,2);
});
function scene(){
 const nodes=[],layers=[],overlays=[],lines=[],windows=[],listeners=[];
 const element=tag=>({tag,children:[],style:{setProperty(k,v){this[k]=v;}},dataset:{},appendChild(child){this.children.push(child);},setAttribute(k,v){this[k]=v;},remove(){this.removed=true;}});
 const listen=()=>{const l={remove(){this.removed=true;}};listeners.push(l);return l;};
 const maps={
  LatLng:class{constructor(lat,lng){this.lat=lat;this.lng=lng;}},LatLngBounds:class{points=[];extend(p){this.points.push(p);}},
  Data:class{features=[];handlers={};constructor({map}){this.map=map;layers.push(this);}setStyle(style){this.style=style;}addGeoJson(json){return json.features.map(raw=>{const values={},f={raw,setProperty:(k,v)=>values[k]=v,getProperty:k=>values[k]};this.features.push(f);return f;});}addListener(name,fn){this.handlers[name]=fn;return listen();}setMap(map){this.map=map;}},
  InfoWindow:class{constructor(){windows.push(this);}setContent(content){this.content=content;}setPosition(){}open(){this.opened=true;}close(){this.opened=false;}},
  Polyline:class{constructor(options){this.options=options;lines.push(this);}addListener(){return listen();}setMap(map){this.map=map;}},
  OverlayView:class{static preventMapHitsAndGesturesFrom(){}setMap(map){this.map=map;if(map){overlays.push(this);this.onAdd();this.draw();}else this.onRemove();}getPanes(){return {overlayMouseTarget:{appendChild:node=>nodes.push(node)}};}getProjection(){return {fromLatLngToDivPixel:()=>({x:10,y:20})};}},
  event:{addListenerOnce:()=>listen()}
 };
 const map={zoom:18,getProjection:()=>({fromLatLngToPoint:p=>({x:p.lng,y:p.lat})}),getZoom(){return this.zoom;},setZoom(zoom){this.zoom=zoom;},setCenter(center){this.center=center;},fitBounds(bounds){this.bounds=bounds;},addListener:()=>listen()};
 return {maps,map,nodes,layers,overlays,lines,windows,listeners,document:{createElement:element}};
}

test('beat length excludes disconnected gaps and keeps saved inspection points separate',()=>{
 const {beatDetails,beatColor}=require('../src/services/beatMap.ts');
 const asset={key:'beat1',geometry:{type:'MultiLineString',coordinates:[[[0,1],[0,1.001]],[[0,2],[0,2.001]]]},points:[{lat:1,lng:0,label:'Gate'},{lat:null,lng:2}]};
 const detail=beatDetails(asset);
 assert.equal(detail.length,'222 m');assert.deepEqual(detail.start,[1,0]);assert.deepEqual(detail.end,[2.001,0]);assert.equal(detail.points.length,1);assert.equal(detail.points[0].label,'Gate');
 assert.equal(beatDetails({geometry:null}).length,'Unavailable');assert.equal(beatColor('beat1'),beatColor('beat1'));assert.notEqual(beatColor('beat1'),beatColor('beat2'));
 assert.equal(beatDetails({geometry:{type:'LineString',coordinates:[[75,23],[75,23]]}}).length,'0 m');
});

test('five references follow route distance and never connect gaps or inherit image evidence',()=>{
 const {beatDetails}=require('../src/services/beatMap.ts');
 const line=beatDetails({geometry:{type:'LineString',coordinates:[[75,23],[75,23.004]]},pointEvidence:[{pointIndex:2,photoCount:1}]});
 assert.equal(line.displayPoints.length,5);
 line.displayPoints.forEach((p,i)=>{assert.ok(Math.abs(p.coordinate[0]-(23+i*.001))<1e-9);assert.equal(p.coordinate[1],75);assert.equal(p.imageReceived,false);assert.equal(p.source,'route reference');});
 const split=beatDetails({geometry:{type:'MultiLineString',coordinates:[[[75,23],[75,23.001]],[[75,24],[75,24.001]]]}});
 assert.equal(split.displayPoints.length,5);assert.ok(split.displayPoints.every(p=>p.coordinate[0]<=23.001||p.coordinate[0]>=24));
 assert.equal(beatDetails({geometry:{type:'LineString',coordinates:[[75,23],[75,23]]}}).referencePoints.length,0);
});

test('beats keep status colours and selected beat details appear on hover',()=>{
 const saved=global.document,f=scene();global.document=f.document;
 const {renderGoogleMap,mapEntries}=require('../src/services/googleMapRenderer.ts');
 const assets=[1,2].map(i=>({key:`beat${i}`,id:String(i),module:'sweeping',name:`Beat ${i}`,state:i===1?'APPROVED':'PENDING',geometry:{type:'LineString',coordinates:[[75,23],[75.001,23.001]]},points:[{lat:23,lng:75,label:'P1'}]})),picked=[];
 try{
  const dispose=renderGoogleMap(f.maps,f.map,mapEntries(assets),[],a=>picked.push(a.key));
  assert.equal(f.nodes.filter(n=>n.className.includes('beat-map-label')).length,0,'details stay hidden until selection');
  const [first,second]=f.layers[0].features;
  assert.equal(f.layers[0].style(first).strokeColor,'#4e9c7e');assert.equal(f.layers[0].style(second).strokeColor,'#c9a04c');
  f.layers[0].handlers.click({feature:first});assert.deepEqual(picked,['beat1']);dispose.select('beat1');
  assert.equal(f.nodes.filter(n=>!n.removed&&n.className.includes('beat-route-label')).length,0);
  f.layers[0].handlers.mouseover({feature:first,latLng:new f.maps.LatLng(23,75)});assert.ok(f.windows[0].opened);assert.match(f.windows[0].content.textContent,/Beat 1/);assert.match(f.windows[0].content.textContent,/Length:/);assert.match(f.windows[0].content.textContent,/Start:/);assert.match(f.windows[0].content.textContent,/End:/);
  f.layers[0].handlers.mouseout();assert.equal(f.windows[0].opened,false);
  assert.equal(f.layers[0].style(first).strokeWeight,9);assert.equal(f.layers[0].style(first).strokeColor,'#2563eb');assert.equal(f.layers[0].style(second).strokeColor,'#c9a04c');assert.equal(f.layers[0].style(second).strokeWeight,4);assert.ok(f.layers[0].style(first).zIndex>f.layers[0].style(second).zIndex);
  const endpoints=f.nodes.filter(n=>!n.removed&&n.className.includes('beat-endpoint'));assert.deepEqual(endpoints.map(n=>n.textContent),['Start','End']);assert.match(endpoints[0].title,/23\.000000, 75\.000000/);assert.match(endpoints[1].title,/23\.001000, 75\.001000/);
  const ends=f.nodes.filter(n=>!n.removed&&n.className.includes('beat-inspection-point'));assert.equal(ends.length,5);
  ends[0].onmouseenter();assert.match(f.windows[0].content.textContent,/Start:/);assert.match(f.windows[0].content.textContent,/End:/);ends[0].onmouseleave();
  dispose.select('beat2');assert.ok(endpoints.every(n=>n.removed));assert.ok(ends.every(n=>n.removed));assert.equal(f.nodes.filter(n=>!n.removed&&n.className.includes('beat-route-label')).length,0);
  f.layers[0].handlers.mouseover({feature:first,latLng:new f.maps.LatLng(23,75)});assert.equal(f.windows[0].opened,false,'unselected beats do not show hover details');
  dispose.select('');assert.equal(f.nodes.filter(n=>!n.removed&&n.className.includes('beat-map-label')).length,0);assert.equal(f.layers[0].style(first).strokeWeight,4);assert.equal(f.layers[0].style(first).strokeColor,'#4e9c7e');
  dispose();assert.ok(f.overlays.every(o=>o.map===null));
 }finally{global.document=saved;}
});

test('five route reference points appear with Start and End when saved points are absent',()=>{
 const saved=global.document,f=scene();global.document=f.document;
 const {renderGoogleMap,mapEntries}=require('../src/services/googleMapRenderer.ts'),{beatDetails}=require('../src/services/beatMap.ts');
 const asset={key:'beat',module:'sweeping',name:'Beat',geometry:{type:'LineString',coordinates:[[75,23],[75.001,23.001],[75.002,23.002]]}};
 try{
  const detail=beatDetails(asset);assert.equal(detail.points.length,0);assert.equal(detail.displayPoints.length,5);assert.equal(detail.referencePoints.length,5);assert.equal(detail.vertices.length,3);
  const dispose=renderGoogleMap(f.maps,f.map,mapEntries([asset]),[],()=>{});dispose.select('beat');
  const markers=f.nodes.filter(n=>!n.removed&&n.className.includes('beat-inspection-point'));
  assert.deepEqual(f.nodes.filter(n=>!n.removed&&n.className.includes('beat-endpoint')).map(n=>n.textContent),['Start','End']);
  assert.equal(markers.length,5);assert.deepEqual(markers.map(n=>n.textContent),['P1','P2','P3','P4','P5']);assert.ok(markers.every(n=>n.className.includes('beat-reference-point')));assert.ok(markers.every(n=>!n.className.includes('has-image')));assert.ok(!f.nodes.some(n=>/^V[0-9]+$/.test(n.textContent||'')));
  const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{BeatMapDetails}=require('../src/components/map/BeatMapDetails.tsx');
  const html=renderToStaticMarkup(React.createElement(BeatMapDetails,{asset}));assert.match(html,/Beat points \(5\)/);assert.match(html,/Route reference \(display only\)/);assert.doesNotMatch(html,/Route vertices|V3/);
  const withSaved=beatDetails({...asset,points:[{lat:23,lng:75,label:'Gate'}]});assert.equal(withSaved.displayPoints.length,5);assert.equal(withSaved.displayPoints[0].label,'Gate');assert.equal(withSaved.displayPoints[0].source,'registered');
  dispose();
 }finally{global.document=saved;}
});

test('switching beats never mixes their point coordinates or image highlights',()=>{
 const saved=global.document,f=scene();global.document=f.document;
 const {renderGoogleMap,mapEntries}=require('../src/services/googleMapRenderer.ts');
 const assets=[
  {key:'a',module:'sweeping',name:'Beat A',points:[{lat:23,lng:75,label:'A1'}],pointEvidence:[{pointIndex:0,photoCount:1}]},
  {key:'b',module:'sweeping',name:'Beat B',points:[{lat:24,lng:76,label:'B1'}],pointEvidence:[]},
 ];
 try{
  const dispose=renderGoogleMap(f.maps,f.map,mapEntries(assets),[],()=>{});
  const markers=()=>f.nodes.filter(n=>!n.removed&&n.className.includes('beat-inspection-point'));
  dispose.select('a');assert.equal(markers().length,1);assert.match(markers()[0].title,/Beat A: A1/);assert.match(markers()[0].title,/23\.000000, 75\.000000/);assert.match(markers()[0].className,/has-image/);
  dispose.select('b');assert.equal(markers().length,1);assert.match(markers()[0].title,/Beat B: B1/);assert.match(markers()[0].title,/24\.000000, 76\.000000/);assert.ok(!markers()[0].className.includes('has-image'));
  dispose();
 }finally{global.document=saved;}
});

test('saved report locations override display references and only actual image points are highlighted',()=>{
 const saved=global.document,f=scene();global.document=f.document;
 const {renderGoogleMap,mapEntries}=require('../src/services/googleMapRenderer.ts'),{beatDetails}=require('../src/services/beatMap.ts');
 const asset={key:'beat',module:'sweeping',name:'Beat',geometry:{type:'LineString',coordinates:[[75,23],[76,24],[77,25]]},pointEvidence:[
  {pointIndex:0,photoCount:1,latitude:23.001,longitude:75.001,coordinateSource:'target',label:'P1'},
  {pointIndex:1,photoCount:1,latitude:23.002,longitude:75.002,coordinateSource:'capture'},
  {pointIndex:2,photoCount:1},
 ]};
 try{
  const detail=beatDetails(asset);assert.equal(detail.registeredPoints.length,0);assert.equal(detail.reportedPoints.length,2);assert.equal(detail.points.length,2);
  assert.deepEqual(detail.points.map(p=>p.source),['reported target','photo capture']);
  const dispose=renderGoogleMap(f.maps,f.map,mapEntries([asset]),[],()=>{});dispose.select('beat');
  const markers=f.nodes.filter(n=>!n.removed&&n.className.includes('beat-inspection-point'));assert.equal(markers.length,5);assert.equal(markers.filter(n=>n.className.includes('has-image')).length,2);assert.match(markers[1].title,/photo capture/);
  const registered=beatDetails({...asset,points:[{lat:23.01,lng:75.01,code:'Gate'}]});assert.equal(registered.points.length,2);assert.deepEqual(registered.points[0].coordinate,[23.01,75.01]);assert.equal(registered.points[0].source,'registered');assert.equal(registered.registeredPoints[0].label,'Gate');
  dispose();
 }finally{global.document=saved;}
});

test('registered points appear on selection and only points with received images are highlighted',()=>{
 const saved=global.document,f=scene();global.document=f.document;
 const {renderGoogleMap,mapEntries}=require('../src/services/googleMapRenderer.ts'),{beatDetails}=require('../src/services/beatMap.ts');
 const asset={key:'beat',module:'sweeping',name:'Beat',points:[{latitude:23,longitude:75,pointCode:'P1'},null,{lat:23.001,lng:75.001,label:'P3'},{coordinates:[75.002,23.002],label:'P4'}],pointEvidence:[{pointIndex:2,photoCount:1}]};
 try{
  const detail=beatDetails(asset);assert.equal(detail.points.length,3);assert.deepEqual(detail.points.map(p=>p.imageReceived),[false,true,false]);
  const entries=mapEntries([asset]);assert.equal(entries.length,1,'beats with only registered point coordinates remain located');
  const dispose=renderGoogleMap(f.maps,f.map,entries,[],()=>{});
  assert.equal(f.nodes.filter(n=>n.className.includes('beat-inspection-point')).length,0);dispose.select('beat');
  const markers=f.nodes.filter(n=>!n.removed&&n.className.includes('beat-inspection-point'));assert.equal(markers.length,3,'all registered points appear for the selected beat');
  assert.equal(markers.filter(n=>n.className.includes('has-image')).length,1);assert.equal(markers[1].textContent,'P3 ✓');assert.match(markers[1].title,/1 image\(s\) received/);assert.match(markers[0].title,/No image received/);
  const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{BeatMapDetails}=require('../src/components/map/BeatMapDetails.tsx');
  const html=renderToStaticMarkup(React.createElement(BeatMapDetails,{asset}));assert.match(html,/1 \/ 3 points with images/);assert.match(html,/point-image-received/);
  dispose();
 }finally{global.document=saved;}
});
test('Google overlays preserve holes, stable boundary colors, dashed zones and overlap selection',()=>{
 const saved=global.document,f=scene();global.document=f.document;
 const {renderGoogleMap,mapEntries}=require('../src/services/googleMapRenderer.ts'),{boundaryColor}=require('../src/services/operationsMap.ts');
 const ring=[[75,23],[76,23],[76,24],[75,24],[75,23]],hole=[[75.2,23.2],[75.3,23.2],[75.3,23.3],[75.2,23.2]],geometry={type:'Polygon',coordinates:[ring,hole]};
 const assets=['APPROVED','PENDING'].map((state,i)=>({key:'asset'+i,id:''+i,module:'sweeping',name:'Beat '+i,state,coordinates:[23.5,75.5],geometry,actors:[],supervisors:[],employees:[]})),picked=[];
 try{
  const dispose=renderGoogleMap(f.maps,f.map,mapEntries(assets),[{id:'ward',name:'Ward',geometry},{id:'zone',name:'Zone',geometry,derived:true,uploadedWardCount:2,totalWardCount:2}],a=>picked.push(a.key));
  assert.equal(f.nodes.length,1);assert.equal(f.nodes[0].dataset.locationCount,'2');assert.match(f.nodes[0].children[0].style['--cluster-color'],/conic-gradient/);
  assert.deepEqual(f.layers[1].features[0].raw.geometry.coordinates,[ring,hole]);assert.equal(f.layers[1].style(f.layers[1].features[0]).strokeColor,boundaryColor('ward'));assert.equal(f.lines.length,2);assert.equal(f.lines[0].options.icons[0].repeat,'12px');
  f.nodes[0].onclick();const box=f.windows[1].content;box.children[1].value='1';box.children[2].onclick();assert.deepEqual(picked,['asset1']);
  f.layers[0].handlers.click({feature:f.layers[0].features[0]});assert.deepEqual(picked,['asset1','asset0']);
  dispose();assert.ok(f.overlays.every(o=>o.map===null));assert.ok(f.layers.every(l=>l.map===null));assert.ok(f.listeners.every(l=>l.removed));
 }finally{global.document=saved;}
});
test('selecting a person focuses assigned assets while keeping zone and ward overlays visible',()=>{
 const saved=global.document,f=scene();global.document=f.document;
 const {renderGoogleMap,mapEntries}=require('../src/services/googleMapRenderer.ts');
 const asset={key:'beat',id:'beat',module:'sweeping',name:'Beat',state:'APPROVED',coordinates:[23.5,75.5],actors:[],supervisors:[],employees:[]};
 const geometry={type:'Polygon',coordinates:[[[74,22],[77,22],[77,25],[74,25],[74,22]]]},boundaries=[{id:'zone',name:'Zone',level:'zone',geometry},{id:'ward',name:'Ward',level:'ward',geometry}];
 try{
  const dispose=renderGoogleMap(f.maps,f.map,mapEntries([asset]),boundaries,()=>{},false,true);
  assert.deepEqual(f.map.center,{lat:23.5,lng:75.5});assert.equal(f.map.bounds,undefined);assert.equal(f.layers[1].features.length,2);assert.equal(f.layers[1].style(f.layers[1].features[0]).strokeWeight,4);assert.equal(f.layers[1].style(f.layers[1].features[1]).strokeWeight,2);dispose();
 }finally{global.document=saved;}
});

test('initial map frames selected wards without distant asset pins widening the city view',()=>{
 const saved=global.document,f=scene();global.document=f.document;
 const {renderGoogleMap,mapEntries,initialMapFocusPoints}=require('../src/services/googleMapRenderer.ts');
 const asset=(id,coordinates)=>({key:id,id,module:'sweeping',name:id,state:'APPROVED',coordinates,actors:[],supervisors:[],employees:[]});
 const entries=mapEntries([asset('local',[23.18,75.78]),asset('distant',[23.7,75.0])]);
 const ward={id:'ward',name:'Ward',level:'ward',geometry:{type:'Polygon',coordinates:[[[75.77,23.17],[75.79,23.17],[75.79,23.19],[75.77,23.17]]]}};
 const zone={id:'zone',name:'Zone',level:'zone',geometry:{type:'Polygon',coordinates:[[[75.6,23],[76,23],[76,23.4],[75.6,23]]]}};
 try{
  const dispose=renderGoogleMap(f.maps,f.map,entries,[zone,ward],()=>{});
  assert.equal(f.map.bounds.points.length,4);
  assert.ok(f.map.bounds.points.every(p=>p.lng>=75.77&&p.lng<=75.79));
  assert.equal(f.nodes.length,2,'Distant records must remain rendered and selectable');
  assert.deepEqual(initialMapFocusPoints(entries,[zone]),[[23,75.6],[23,76],[23.4,76],[23,75.6]]);
  assert.deepEqual(initialMapFocusPoints([], [ward]),[[23.17,75.77],[23.17,75.79],[23.19,75.79],[23.17,75.77]]);
  assert.deepEqual(initialMapFocusPoints(entries,[]),entries.map(e=>e.point));
  dispose();
 }finally{global.document=saved;}
});

test('NOT_REPORTED beats use Teal (#0891b2) and uncovered roads render in Red (#dc2626) below beats with admin remove action',async()=>{
 const saved=global.document,f=scene();global.document=f.document;
 const {renderGoogleMap,mapEntries}=require('../src/services/googleMapRenderer.ts');
 const beat={key:'beat1',id:'1',module:'sweeping',name:'Unreported Beat',state:'NOT_REPORTED',geometry:{type:'LineString',coordinates:[[75.78,23.18],[75.781,23.181]]},actors:[],supervisors:[],employees:[]};
 const removed=[];
 const roads=[{id:'road-1',name:'Uncovered Lane',roadType:'residential',source:'OSM',geometry:{type:'LineString',coordinates:[[75.782,23.18],[75.783,23.181]]},lengthMeters:150}];
 try{
  const dispose=renderGoogleMap(f.maps,f.map,mapEntries([beat]),[],()=>{},false,false,{roads,canRemove:true,onRemove:id=>{removed.push(id);}});
  const routeFeature=f.layers[0].features[0];
  assert.equal(f.layers[0].style(routeFeature).strokeColor,'#0891b2');
  const uncoveredLayer=f.layers[2];
  assert.equal(uncoveredLayer.features.length,1);
  const roadFeature=uncoveredLayer.features[0];
  assert.equal(uncoveredLayer.style(roadFeature).strokeColor,'#dc2626');
  assert.ok(uncoveredLayer.style(roadFeature).zIndex<f.layers[0].style(routeFeature).zIndex,'uncovered roads must sit below beats');
  uncoveredLayer.handlers.click({feature:roadFeature,latLng:new f.maps.LatLng(23.18,75.782)});
  const popup=f.windows[1].content;
  const removeBtn=popup.children.find(c=>c.tag==='button');
  assert.ok(removeBtn,'admin sees Remove from map action');
  assert.equal(removeBtn.textContent,'Remove from map');
  removeBtn.onclick();
  assert.deepEqual(removed,['road-1']);

  // Non-admin viewer does not see Remove from map button
  dispose.setUncoveredRoads(roads,{canRemove:false});
  uncoveredLayer.handlers.click({feature:uncoveredLayer.features[0],latLng:new f.maps.LatLng(23.18,75.782)});
  const viewerPopup=f.windows[1].content;
  assert.equal(viewerPopup.children.some(c=>c.tag==='button'),false);

  const css=fs.readFileSync(path.join(__dirname,'../src/index.css'),'utf8');
  assert.match(css,/\.bar-neutral\s*\{\s*background:\s*#0891b2/);
  assert.match(css,/\.ryg-neutral\s*\{\s*background:\s*#0891b2/);
  dispose();
 }finally{global.document=saved;}
});

test('OperationalMap shows Uncovered Roads toggle ON by default and restricts draw tools to City/Super Admin',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
 const {OperationalMap}=require('../src/components/map/OperationalMap.tsx');
 const {matrixStore}=require('../src/services/store.ts');
 const origGetDateRange=matrixStore.getDateRange;
 matrixStore.getDateRange=()=>({from:'2026-12-07',to:'2026-12-07'});
 try{
  const adminHtml=renderToStaticMarkup(React.createElement(OperationalMap,{reports:[],onSelectReport(){},cityId:'city-1',currentUser:{id:'u1',name:'Admin',email:'',phone:'',role:'CITY_ADMIN',cityId:'city-1',status:'active',createdAt:''}}));
  assert.match(adminHtml,/aria-pressed="true"[^>]*>.*?Uncovered Roads/);
  assert.match(adminHtml,/Draw Uncovered Road/);
  assert.match(adminHtml,/Sync OSM Roads/);

  const commHtml=renderToStaticMarkup(React.createElement(OperationalMap,{reports:[],onSelectReport(){},cityId:'city-1',currentUser:{id:'u2',name:'Comm',email:'',phone:'',role:'COMMISSIONER',cityId:'city-1',status:'active',createdAt:''}}));
  assert.match(commHtml,/aria-pressed="true"[^>]*>.*?Uncovered Roads/);
  assert.doesNotMatch(commHtml,/Draw Uncovered Road/);
 }finally{matrixStore.getDateRange=origGetDateRange;}
});

test('scopedMapBoundaries shows only selected ward boundary when a ward is chosen',()=>{
 const {scopedMapBoundaries}=require('../src/services/operationsMap.ts');
 const poly={type:'Polygon',coordinates:[[[75,23],[76,23],[76,24],[75,24],[75,23]]]};
 const data={boundaries:{zones:[{id:'z4',name:'Zone 4',geometry:poly}],wards:[{id:'w44',zoneId:'z4',name:'Ward 44',geometry:poly},{id:'w45',zoneId:'z4',name:'Ward 45',geometry:poly}]}};
 assert.deepEqual(scopedMapBoundaries(data,'z4','').map(b=>b.id),['z4','w44','w45']);
 assert.deepEqual(scopedMapBoundaries(data,'z4','w44').map(b=>b.id),['w44']);
 assert.deepEqual(scopedMapBoundaries(data,'','w44').map(b=>b.id),['w44']);
});

test('renderGoogleMap highlights and selects clicked boundary polygons',()=>{
 const saved=global.document,f=scene();global.document=f.document;
 const {renderGoogleMap}=require('../src/services/googleMapRenderer.ts');
 const poly={type:'Polygon',coordinates:[[[75,23],[76,23],[76,24],[75,24],[75,23]]]};
 const boundaries=[{id:'w1',name:'Ward 1',level:'ward',geometry:poly},{id:'w2',name:'Ward 2',level:'ward',geometry:poly}];
 const picked=[];
 try{
  const dispose=renderGoogleMap(f.maps,f.map,[],boundaries,()=>{});
  dispose.selectBoundary('w1',b=>picked.push(b.id));
  const [f1,f2]=f.layers[1].features;
  assert.equal(f.layers[1].style(f1).strokeColor,'#dc2626');
  assert.equal(f.layers[1].style(f1).strokeWeight,5);
  assert.notEqual(f.layers[1].style(f2).strokeColor,'#dc2626');
  f.layers[1].handlers.click({feature:f2});
  assert.deepEqual(picked,['w2']);
  const {boundaryColor}=require('../src/services/operationsMap.ts');
  for(const id of ['w1','w2','w44','z4','ward-a','ward-b']){
   assert.ok(!['#0891b2','#b45309','#cd626b','#c9a04c','#4e9c7e','#dc2626'].includes(boundaryColor(id)));
  }
  dispose();
 }finally{global.document=saved;}
});

test('clipUncoveredRoadsToBoundaries clips crossing roads inside polygon and ignores stale wardId',()=>{
 const {clipUncoveredRoadsToBoundaries}=require('../src/services/operationsMap.ts');
 const wardPoly={
  type:'Polygon',
  coordinates:[[[75.78,23.18],[75.782,23.18],[75.782,23.182],[75.78,23.182],[75.78,23.18]]]
 };
 const roads=[
  {
   id:'cross',
   name:'Crossing Highway',
   source:'OSM',
   wardId:'wrong-ward',
   geometry:{type:'LineString',coordinates:[[75.779,23.181],[75.784,23.181]]},
   lengthMeters:500
  },
  {
   id:'outside-stale',
   name:'Outside Stale Road',
   source:'OSM',
   wardId:'selected-ward',
   geometry:{type:'LineString',coordinates:[[75.79,23.181],[75.792,23.181]]},
   lengthMeters:200
  }
 ];
 const clipped=clipUncoveredRoadsToBoundaries(roads,[wardPoly]);
 assert.deepEqual(clipped.map(r=>r.id),['cross']);
 const xs=clipped[0].geometry.coordinates.map(c=>c[0]);
 assert.ok(Math.min(...xs)>=75.78-1e-6);
 assert.ok(Math.max(...xs)<=75.782+1e-6);
 assert.ok(clipped[0].lengthMeters>150&&clipped[0].lengthMeters<250);
});

test('cityBoundaryGeometries collects zone and uncovered ward boundaries for whole-city road clipping',()=>{
 const {cityBoundaryGeometries,clipUncoveredRoadsToBoundaries}=require('../src/services/operationsMap.ts');
 const zone1Poly={type:'Polygon',coordinates:[[[75.78,23.18],[75.782,23.18],[75.782,23.182],[75.78,23.182],[75.78,23.18]]]};
 const orphanWardPoly={type:'Polygon',coordinates:[[[75.79,23.18],[75.792,23.18],[75.792,23.182],[75.79,23.182],[75.79,23.18]]]};
 const data={
  boundaries:{
   zones:[{id:'z1',geometry:zone1Poly}],
   wards:[{id:'w1',zoneId:'z1',geometry:zone1Poly},{id:'w2',zoneId:'z2',geometry:orphanWardPoly}]
  }
 };
 const geoms=cityBoundaryGeometries(data);
 assert.equal(geoms.length,2);
 const roads=[
  {id:'inside-and-out',name:'City Edge Road',source:'OSM',geometry:{type:'LineString',coordinates:[[75.778,23.181],[75.784,23.181]]},lengthMeters:600},
  {id:'outside',name:'Outside City',source:'OSM',geometry:{type:'LineString',coordinates:[[75.81,23.181],[75.82,23.181]]},lengthMeters:1000},
  {id:'orphan-ward',name:'Ward 2 Road',source:'OSM',geometry:{type:'LineString',coordinates:[[75.7905,23.181],[75.7915,23.181]]},lengthMeters:100},
 ];
 const clipped=clipUncoveredRoadsToBoundaries(roads,geoms);
 assert.deepEqual(clipped.map(r=>r.id),['inside-and-out','orphan-ward']);
 const xs=clipped[0].geometry.coordinates.map(c=>c[0]);
 assert.ok(Math.min(...xs)>=75.78-1e-6);
 assert.ok(Math.max(...xs)<=75.782+1e-6);
});

test('boundary enhancement: My-Maps shade hierarchy, hover highlight, spotlight mask and ward labels',()=>{
 const saved=global.document,f=scene();global.document=f.document;
 const {renderGoogleMap}=require('../src/services/googleMapRenderer.ts');
 const {boundaryAppearance,boundaryCentroid,boundaryColor,boundarySpotlightMask,shortBoundaryLabel}=require('../src/services/operationsMap.ts');
 const wardPoly={type:'Polygon',coordinates:[[[75.77,23.17],[75.79,23.17],[75.79,23.19],[75.77,23.19],[75.77,23.17]]]};
 const zonePoly={type:'Polygon',coordinates:[[[75.75,23.15],[75.82,23.15],[75.82,23.22],[75.75,23.22],[75.75,23.15]]]};
 try{
  assert.equal(boundaryAppearance({color:'#ea580c',level:'ward',hasWards:true,shadeMode:'auto'}).fillOpacity,0.26);
  assert.equal(boundaryAppearance({color:'#ea580c',level:'ward',hasWards:true,shadeMode:'strong'}).fillOpacity,0.38);
  assert.equal(boundaryAppearance({color:'#7c3aed',level:'zone',hasWards:true,shadeMode:'auto'}).fillOpacity,0.03);
  assert.equal(shortBoundaryLabel('Ward 51 - P. Deendayal (from 1/1 wards)'),'Ward 51');
  const center=boundaryCentroid(wardPoly);
  assert.ok(center&&Math.abs(center[0]-23.18)<1e-6&&Math.abs(center[1]-75.78)<1e-6);

  const mask=boundarySpotlightMask([wardPoly]);
  assert.equal(mask.coordinates.length,2);
  assert.deepEqual(mask.coordinates[0][0],[-180,-85]);
  assert.equal(boundaryColor('w51').startsWith('#'),true);

  const boundaries=[
   {id:'z1',name:'Zone 1',level:'zone',geometry:zonePoly},
   {id:'w51',name:'Ward 51 - P. Deendayal',level:'ward',geometry:wardPoly},
  ];
  const dispose=renderGoogleMap(f.maps,f.map,[],boundaries,()=>{},false,false,undefined,{shadeMode:'auto',showLabels:true,spotlight:false});
  const [zoneFeature,wardFeature]=f.layers[1].features;
  assert.equal(f.layers[1].style(zoneFeature).fillOpacity,0.03);
  assert.equal(f.layers[1].style(wardFeature).fillOpacity,0.26);

  f.layers[1].handlers.mouseover({feature:wardFeature,latLng:new f.maps.LatLng(23.18,75.78)});
  assert.equal(f.layers[1].style(wardFeature).fillOpacity,0.4);
  assert.equal(f.layers[1].style(wardFeature).strokeWeight,4);
  f.layers[1].handlers.mouseout();
  assert.equal(f.layers[1].style(wardFeature).fillOpacity,0.26);

  const labels=f.nodes.filter(n=>!n.removed&&n.className==='boundary-map-label');
  assert.equal(labels.length,1);
  assert.equal(labels[0].textContent,'Ward 51');

  dispose.setBoundaryOptions({spotlight:true,shadeMode:'strong'});
  assert.equal(f.layers[3].features.length,1,'spotlight dim mask created after uncovered layer');
  assert.equal(f.layers[3].style(f.layers[3].features[0]).clickable,false);
  assert.equal(f.layers[3].style(f.layers[3].features[0]).fillOpacity,0.26);
  assert.ok(f.lines.some(l=>l.options.strokeColor==='#ffffff'&&l.options.strokeWeight===7));
  assert.equal(f.layers[1].style(wardFeature).fillOpacity,0.28);

  const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
  const {OperationalMap}=require('../src/components/map/OperationalMap.tsx');
  const {matrixStore}=require('../src/services/store.ts');
  const origGetDateRange=matrixStore.getDateRange;
  matrixStore.getDateRange=()=>({from:'2026-12-08',to:'2026-12-08'});
  try{
   const html=renderToStaticMarkup(React.createElement(OperationalMap,{reports:[],onSelectReport(){},cityId:'city-1',currentUser:{id:'u1',name:'Admin',email:'',phone:'',role:'CITY_ADMIN',cityId:'city-1',status:'active',createdAt:''}}));
   assert.match(html,/Boundary shading options/);
   assert.match(html,/aria-pressed="true"[^>]*>Auto/);
   assert.match(html,/aria-pressed="true"[^>]*>Ward labels/);
  }finally{matrixStore.getDateRange=origGetDateRange;}

  dispose();
 }finally{global.document=saved;}
});
