import type { OperationalModuleId } from '../types';
import {canonicalModuleKey} from './moduleKeys';
import {personnelAssignedToWard,personnelScope} from './personnelScope';
export interface MapAsset {key:string;id:string;module:OperationalModuleId;name:string;state:string;zoneId:string;wardId:string;zoneName:string;wardName:string;reportId?:string;coordinates?:[number,number];geometry?:any;points?:{lat?:number;lng?:number;latitude?:number;longitude?:number;lon?:number;coordinates?:number[];label?:string;code?:string;name?:string;pointCode?:string;pointName?:string}[];pointEvidence?:{pointIndex:number;photoCount:number;latitude?:number;longitude?:number;coordinateSource?:'target'|'capture';label?:string}[];actors:any[];supervisors:any[];employees:any[];workflow?:any;address?:string;reportedSegments?:number;totalSegments?:number;}
export interface UncoveredRoad {id:string;name:string;roadType?:string|null;source:'OSM'|'ADMIN_MANUAL';externalId?:string|null;zoneId?:string|null;wardId?:string|null;geometry:any;lengthMeters?:number;}
export const UNCOVERED_ROAD_COLOR='#dc2626';
export const MODULE_COLORS:Record<OperationalModuleId,string>={sweeping:'#3a76b8',toilets:'#8a6cc0',litter_bins:'#d59348',nala:'#2b9aa4',ctu_gvp:'#55a581'};
const BOUNDARY_COLORS=['#ea580c','#16a34a','#7c3aed','#e11d48','#0284c7','#ca8a04','#0d9488','#c026d3','#4f46e5','#65a30d'];
export function boundaryColor(id:string):string {
  let hash=0;for(const char of id)hash=(Math.imul(hash,31)+char.charCodeAt(0))>>>0;
  return BOUNDARY_COLORS[hash%BOUNDARY_COLORS.length];
}
export type BoundaryShadeMode='auto'|'strong'|'off';
export function spotlightMaskOpacity(shadeMode:BoundaryShadeMode='auto'):number {
  return shadeMode==='strong'?0.26:shadeMode==='off'?0.08:0.18;
}
export function boundaryAppearance(opts:{color:string;level?:'zone'|'ward';derived?:boolean;active?:boolean;hovered?:boolean;hasWards?:boolean;shadeMode?:BoundaryShadeMode;spotlight?:boolean}) {
  const shadeMode=opts.shadeMode??'auto',isZone=opts.level==='zone',active=!!opts.active,hovered=!!opts.hovered,hasWards=!!opts.hasWards,spotlight=!!opts.spotlight;
  const strokeColor=active?'#dc2626':opts.color;
  const strokeWeight=active?5:hovered?(isZone?4.5:4):isZone?4:spotlight?3.5:2;
  const strokeOpacity=opts.derived&&!active?0:shadeMode==='off'?0.8:0.95;
  const fillOpacity=active?0.24:hovered?(isZone&&hasWards?0.14:shadeMode==='strong'?0.5:0.4):shadeMode==='off'?0.02:(isZone&&hasWards)?0.03:spotlight?(shadeMode==='strong'?0.28:0.14):(shadeMode==='strong'?0.38:0.26);
  const zIndex=active?4:hovered?3:isZone?2:1;
  return {strokeColor,fillColor:strokeColor,strokeWeight,strokeOpacity,fillOpacity,zIndex};
}
export type MapTeamRole='EMPLOYEE'|'SUPERVISOR';
export interface MapTeamPerson {id:string;name:string;role:MapTeamRole;locationKeys:string[];modules:OperationalModuleId[];}
export interface MapPersonnel {id:string;cityId:string;name:string;role:MapTeamRole;zoneIds:string[];wardIds:string[];modules:{key:string;zoneIds:string[];wardIds:string[]}[];}
const MAP_MODULE_KEYS:Record<OperationalModuleId,string>={sweeping:'SWEEPING',toilets:'TOILET',litter_bins:'LITTERBINS',nala:'NALA',ctu_gvp:'TASKFORCE'};
/** Directory totals use exactly the personnel screen's scope rules, independently of asset links. */
export function mapPersonnelTeam(directory:MapPersonnel[],assets:MapAsset[],scope:{cityId:string;zone:string;ward:string;modules:string[];wards:{id:string;zoneId:string}[];wardIds?:string[]}):MapTeamPerson[]{
  const linked=new Map(mapAssignedPeople(assets).map(p=>[`${p.role}:${p.id}`,p]));
  const allModules=Object.keys(MAP_MODULE_KEYS).every(key=>scope.modules.includes(key));
  const chosenKeys=new Set(scope.modules.map(key=>MAP_MODULE_KEYS[key]));
  const people=new Map<string,MapTeamPerson>();
  for(const person of directory){
    if(person.cityId!==scope.cityId||!['EMPLOYEE','SUPERVISOR'].includes(person.role))continue;
    const modules=(person.modules||[]).filter(m=>allModules||chosenKeys.has(canonicalModuleKey(m.key)));
    if(!allModules&&!modules.length)continue;
    const user={assignedZoneIds:allModules?person.zoneIds:modules.flatMap(m=>m.zoneIds.length?m.zoneIds:person.zoneIds),assignedWardIds:allModules?person.wardIds:modules.flatMap(m=>m.wardIds.length?m.wardIds:person.wardIds),moduleAssignments:modules};
    const geography=personnelScope(user,scope.wards);
    if(scope.zone&&!geography.zoneIds.includes(scope.zone))continue;
    if(scope.wardIds&&!scope.ward&&!scope.wards.some(w=>scope.wardIds!.includes(w.id)&&personnelAssignedToWard(user,w)))continue;
    const ward=scope.wards.find(w=>w.id===scope.ward);
    if(scope.ward&&(!ward||!personnelAssignedToWard(user,ward)))continue;
    const key=`${person.role}:${person.id}`,assignment=linked.get(key);
    people.set(key,{id:person.id,name:person.name,role:person.role,locationKeys:assignment?.locationKeys||[],modules:(Object.keys(MAP_MODULE_KEYS) as OperationalModuleId[]).filter(key=>modules.some(m=>canonicalModuleKey(m.key)===MAP_MODULE_KEYS[key]))});
  }
  return [...people.values()].sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
}
/** Assignment arrays are authoritative; report actors may include former assignees and reviewers. */
export function mapAssignedPeople(assets:MapAsset[]):MapTeamPerson[]{
  const people=new Map<string,MapTeamPerson>();
  for(const asset of assets)for(const [role,assigned] of [['EMPLOYEE',asset.employees],['SUPERVISOR',asset.supervisors]] as const){
    for(const person of assigned||[]){
      if(!person?.id)continue;
      const key=`${role}:${person.id}`,existing=people.get(key)||{id:person.id,name:person.name||'Name unavailable',role,locationKeys:[],modules:[]};
      if(!existing.locationKeys.includes(asset.key))existing.locationKeys.push(asset.key);
      if(!existing.modules.includes(asset.module))existing.modules.push(asset.module);
      people.set(key,existing);
    }
  }
  return [...people.values()].sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
}
export function mapAssetHasStaff(asset:MapAsset,id:string,role?:MapTeamRole|''):boolean {
  const people=role==='EMPLOYEE'?asset.employees:role==='SUPERVISOR'?asset.supervisors:[...asset.actors,...asset.supervisors,...asset.employees];
  return people.some(p=>p.id===id);
}
/** Keep zone and ward boundaries visible unless a specific ward is chosen. */
export function scopedMapBoundaries(data:any,zone:string,ward:string,focus?:{zoneIds:string[];wardIds:string[]}|null){
  const allWards=data?.boundaries?.wards||[];
  if(ward)return allWards.filter((b:any)=>b.id===ward).map((b:any)=>({...b,level:'ward'}));
  if(focus)return [
    ...(data?.boundaries?.zones||[]).filter((b:any)=>focus.zoneIds.includes(b.id)).map((b:any)=>({...b,level:'zone'})),
    ...allWards.filter((b:any)=>focus.wardIds.includes(b.id)).map((b:any)=>({...b,level:'ward'})),
  ];
  return [
    ...(data?.boundaries?.zones||[]).filter((b:any)=>!zone||b.id===zone).map((b:any)=>({...b,level:'zone'})),
    ...allWards.filter((b:any)=>!zone||b.zoneId===zone).map((b:any)=>({...b,level:'ward'})),
  ];
}
export function validCoordinates(lat:unknown,lng:unknown):[number,number]|undefined {
  if(lat===null||lng===null||lat===undefined||lng===undefined||lat===''||lng==='')return;
  const a=Number(lat),b=Number(lng);return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180&&(a!==0||b!==0)?[a,b]:undefined;
}
export function geometryPoints(geometry:any):[number,number][] {
  if(typeof geometry==='string'){try{return geometryPoints(JSON.parse(geometry));}catch{return [];}}
  if(!geometry)return [];
  if(geometry.type==='Feature')return geometryPoints(geometry.geometry);
  if(geometry.type==='FeatureCollection')return (geometry.features || []).flatMap(geometryPoints);
  const walk=(coords:any):[number,number][]=>{if(!Array.isArray(coords))return [];if(typeof coords[0]==='number'){const p=validCoordinates(coords[1],coords[0]);return p?[p]:[];}return coords.flatMap(walk);};
  return walk(geometry.coordinates);
}
export function mapAssets(data:any):MapAsset[] {
  const groups:[string,OperationalModuleId][]=[['beats','sweeping'],['toilets','toilets'],['bins','litter_bins'],['nalas','nala'],['gvps','ctu_gvp']];
  return groups.flatMap(([group,module])=>(Array.isArray(data?.[group])?data[group]:[]).map((r:any)=>{let geometry=r.geometry;if(typeof geometry==='string'){try{geometry=JSON.parse(geometry);}catch{geometry=undefined;}}return {...r,key:`${module}:${r.id}`,module,state:r.state || 'NOT_REPORTED',zoneId:r.zoneId || '',wardId:r.wardId || '',coordinates:validCoordinates(r.latitude,r.longitude),geometry,actors:r.actors || [],supervisors:r.supervisors || [],employees:r.employees || []};}));
}
export function reportCoordinates(raw:any):[number,number] {
  const asset=raw.toilet || raw.bin || raw.beat || raw.nala || raw.feederPoint || {},p=raw.payload || {};
  const candidates=[raw,raw.location,raw.coordinates,asset,asset.location,p,p.location,p.coordinates,...(Array.isArray(p.points)?p.points:[])];
  for(const item of candidates){if(!item)continue;const pair=Array.isArray(item)?validCoordinates(item[0],item[1]):validCoordinates(item.latitude ?? item.lat,item.longitude ?? item.lng ?? item.lon);if(pair)return pair;}
  const points=geometryPoints(raw.geometry || asset.geometry);return points[0] || [0,0];
}
function parseGeo(geometry:any):any {
  if(typeof geometry==='string'){try{return JSON.parse(geometry);}catch{return null;}}
  return geometry || null;
}
function extractPolygonRingsList(geometry:any):number[][][][] {
  const g=parseGeo(geometry);
  if(!g)return [];
  if(g.type==='Feature')return extractPolygonRingsList(g.geometry);
  if(g.type==='FeatureCollection')return (g.features || []).flatMap(extractPolygonRingsList);
  if(g.type==='Polygon'&&Array.isArray(g.coordinates))return [g.coordinates];
  if(g.type==='MultiPolygon'&&Array.isArray(g.coordinates))return g.coordinates;
  return [];
}
function extractLineStrings(geometry:any):number[][][] {
  const g=parseGeo(geometry);
  if(!g)return [];
  if(g.type==='Feature')return extractLineStrings(g.geometry);
  if(g.type==='FeatureCollection')return (g.features || []).flatMap(extractLineStrings);
  if(g.type==='LineString'&&Array.isArray(g.coordinates))return [g.coordinates];
  if(g.type==='MultiLineString'&&Array.isArray(g.coordinates))return g.coordinates;
  return [];
}
function pointInRing(lng:number,lat:number,ring:number[][]):boolean {
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const xi=Number(ring[i]?.[0]),yi=Number(ring[i]?.[1]),xj=Number(ring[j]?.[0]),yj=Number(ring[j]?.[1]);
    if(!Number.isFinite(xi)||!Number.isFinite(yi)||!Number.isFinite(xj)||!Number.isFinite(yj))continue;
    if(((yi>lat)!==(yj>lat))&&(lng<((xj-xi)*(lat-yi))/((yj-yi)||1e-12)+xi))inside=!inside;
  }
  return inside;
}
function pointInPolygonRings(lng:number,lat:number,rings:number[][][]):boolean {
  if(!rings.length||!pointInRing(lng,lat,rings[0]))return false;
  for(let i=1;i<rings.length;i++){if(pointInRing(lng,lat,rings[i]))return false;}
  return true;
}
function segmentIntersectionT(ax:number,ay:number,bx:number,by:number,cx:number,cy:number,dx:number,dy:number):number|null {
  const rx=bx-ax,ry=by-ay,sx=dx-cx,sy=dy-cy,denom=rx*sy-ry*sx;
  if(Math.abs(denom)<1e-12)return null;
  const qpx=cx-ax,qpy=cy-ay,t=(qpx*sy-qpy*sx)/denom,u=(qpx*ry-qpy*rx)/denom;
  if(t>=-1e-9&&t<=1+1e-9&&u>=-1e-9&&u<=1+1e-9)return Math.max(0,Math.min(1,t));
  return null;
}
function haversineMetersLngLat(a:number[],b:number[]):number {
  const toRad=(d:number)=>(d*Math.PI)/180,R=6371000;
  const dLat=toRad(b[1]-a[1]),dLng=toRad(b[0]-a[0]),lat1=toRad(a[1]),lat2=toRad(b[1]);
  const h=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLng/2)**2;
  return 2*R*Math.asin(Math.min(1,Math.sqrt(h)));
}
function lineLengthMeters(coords:number[][]):number {
  let sum=0;for(let i=1;i<coords.length;i++)sum+=haversineMetersLngLat(coords[i-1],coords[i]);
  return sum;
}
export function cityBoundaryGeometries(data:any):any[] {
  const wards=Array.isArray(data?.boundaries?.wards)?data.boundaries.wards:[],zones=Array.isArray(data?.boundaries?.zones)?data.boundaries.zones:[];
  const zoneIdsWithGeometry=new Set(zones.filter((b:any)=>b?.geometry).map((b:any)=>b.id));
  return [
    ...zones.filter((b:any)=>b?.geometry).map((b:any)=>b.geometry),
    ...wards.filter((b:any)=>b?.geometry&&(!b.zoneId||!zoneIdsWithGeometry.has(b.zoneId))).map((b:any)=>b.geometry),
  ];
}
export function clipUncoveredRoadsToBoundaries(roads:UncoveredRoad[],boundaryGeometries:any[]):UncoveredRoad[] {
  const polys=boundaryGeometries.flatMap(extractPolygonRingsList);
  if(!polys.length)return roads;
  const polyBoxes=polys.map(rings=>{
    let minLng=Infinity,maxLng=-Infinity,minLat=Infinity,maxLat=-Infinity;
    for(const ring of rings)for(const pt of ring){
      const x=Number(pt?.[0]),y=Number(pt?.[1]);
      if(Number.isFinite(x)&&Number.isFinite(y)){minLng=Math.min(minLng,x);maxLng=Math.max(maxLng,x);minLat=Math.min(minLat,y);maxLat=Math.max(maxLat,y);}
    }
    return {rings,minLng,maxLng,minLat,maxLat};
  });
  const insideAny=(lng:number,lat:number)=>polyBoxes.some(p=>lng>=p.minLng&&lng<=p.maxLng&&lat>=p.minLat&&lat<=p.maxLat&&pointInPolygonRings(lng,lat,p.rings));
  const out:UncoveredRoad[]=[];
  for(const road of roads){
    const lines=extractLineStrings(road.geometry),kept:number[][][]=[];
    for(const line of lines){
      let cur:number[][]=[];
      for(let i=1;i<line.length;i++){
        const a=line[i-1],b=line[i];
        if(!Array.isArray(a)||!Array.isArray(b)||a.length<2||b.length<2)continue;
        const eMinLng=Math.min(a[0],b[0]),eMaxLng=Math.max(a[0],b[0]),eMinLat=Math.min(a[1],b[1]),eMaxLat=Math.max(a[1],b[1]);
        const ts=[0,1];
        for(const poly of polyBoxes){
          if(eMaxLng<poly.minLng||eMinLng>poly.maxLng||eMaxLat<poly.minLat||eMinLat>poly.maxLat)continue;
          for(const ring of poly.rings){
            for(let j=0;j<ring.length;j++){
              const c=ring[j],d=ring[(j+1)%ring.length];
              if(!c||!d)continue;
              if(Math.max(c[0],d[0])<eMinLng||Math.min(c[0],d[0])>eMaxLng||Math.max(c[1],d[1])<eMinLat||Math.min(c[1],d[1])>eMaxLat)continue;
              const t=segmentIntersectionT(a[0],a[1],b[0],b[1],c[0],c[1],d[0],d[1]);
              if(t!==null)ts.push(t);
            }
          }
        }
        ts.sort((x,y)=>x-y);
        const uniq:number[]=[];
        for(const t of ts){if(!uniq.length||t-uniq[uniq.length-1]>1e-9)uniq.push(t);}
        for(let k=1;k<uniq.length;k++){
          const t0=uniq[k-1],t1=uniq[k];
          if(t1-t0<=1e-7)continue;
          const midT=(t0+t1)/2,mLng=a[0]+(b[0]-a[0])*midT,mLat=a[1]+(b[1]-a[1])*midT;
          if(!insideAny(mLng,mLat))continue;
          const p0=[a[0]+(b[0]-a[0])*t0,a[1]+(b[1]-a[1])*t0],p1=[a[0]+(b[0]-a[0])*t1,a[1]+(b[1]-a[1])*t1];
          if(!cur.length){cur=[p0,p1];continue;}
          const last=cur[cur.length-1];
          if(Math.hypot(last[0]-p0[0],last[1]-p0[1])<=1e-7)cur.push(p1);
          else{if(lineLengthMeters(cur)>=3)kept.push(cur);cur=[p0,p1];}
        }
      }
      if(cur.length>=2&&lineLengthMeters(cur)>=3)kept.push(cur);
    }
    if(!kept.length)continue;
    const lengthMeters=Math.round(kept.reduce((s,l)=>s+lineLengthMeters(l),0));
    out.push({...road,geometry:kept.length===1?{type:'LineString',coordinates:kept[0]}:{type:'MultiLineString',coordinates:kept},lengthMeters});
  }
  return out;
}
function ringSignedArea(ring:number[][]):number {
  let sum=0;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[j],b=ring[i];
    if(!a||!b)continue;
    sum+=(Number(a[0])*Number(b[1]))-(Number(b[0])*Number(a[1]));
  }
  return sum/2;
}
function closeRing(ring:number[][]):number[][] {
  const clean=ring.filter(p=>Array.isArray(p)&&Number.isFinite(Number(p[0]))&&Number.isFinite(Number(p[1]))).map(p=>[Number(p[0]),Number(p[1])]);
  if(clean.length<3)return [];
  const first=clean[0],last=clean[clean.length-1];
  if(first[0]!==last[0]||first[1]!==last[1])clean.push([first[0],first[1]]);
  return clean.length>=4?clean:[];
}
export function shortBoundaryLabel(name:string):string {
  const clean=(name||'').replace(/\s+\(from\s+\d+\/\d+\s+wards\)$/i,'').trim();
  const base=clean.split(/\s+[-\u2013\u00b7]\s+/)[0]?.trim()||clean;
  return base.length>16?`${base.slice(0,15)}\u2026`:base;
}
export function boundaryCentroid(geometry:any):[number,number]|undefined {
  const polys=extractPolygonRingsList(geometry);
  if(!polys.length)return;
  let bestRing:number[][]=polys[0][0]||[],bestArea=0;
  for(const poly of polys){
    const ring=poly[0]||[],area=Math.abs(ringSignedArea(ring));
    if(area>bestArea){bestArea=area;bestRing=ring;}
  }
  const closed=closeRing(bestRing);
  if(!closed.length)return;
  let minLng=Infinity,maxLng=-Infinity,minLat=Infinity,maxLat=-Infinity,sumLng=0,sumLat=0,n=closed.length-1;
  for(let i=0;i<n;i++){
    const [lng,lat]=closed[i];
    minLng=Math.min(minLng,lng);maxLng=Math.max(maxLng,lng);minLat=Math.min(minLat,lat);maxLat=Math.max(maxLat,lat);
    sumLng+=lng;sumLat+=lat;
  }
  const avgLng=sumLng/n,avgLat=sumLat/n;
  if(pointInRing(avgLng,avgLat,closed))return [avgLat,avgLng];
  const midLng=(minLng+maxLng)/2,midLat=(minLat+maxLat)/2;
  if(pointInRing(midLng,midLat,closed))return [midLat,midLng];
  const xs:number[]=[];
  for(let i=0;i<n;i++){
    const [x1,y1]=closed[i],[x2,y2]=closed[i+1];
    if((y1>midLat)!==(y2>midLat))xs.push(x1+((midLat-y1)*(x2-x1))/((y2-y1)||1e-12));
  }
  xs.sort((a,b)=>a-b);
  if(xs.length>=2)return [midLat,(xs[0]+xs[1])/2];
  return [midLat,midLng];
}
export function boundarySpotlightMask(geometries:any[]):any|null {
  const holes:number[][][]= [];
  for(const geom of geometries){
    for(const poly of extractPolygonRingsList(geom)){
      const closed=closeRing(poly[0]||[]);
      if(!closed.length)continue;
      holes.push(ringSignedArea(closed)>0?closed.slice().reverse():closed);
    }
  }
  if(!holes.length)return null;
  const worldRing=[[-180,-85],[180,-85],[180,85],[-180,85],[-180,-85]];
  return {type:'Polygon',coordinates:[worldRing,...holes]};
}
