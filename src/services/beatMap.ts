import {validCoordinates, type MapAsset} from './operationsMap';
import {statusLabel} from './presentation';

/** Keep disconnected KML lines separate so their gaps never count as route length. */
export function beatPaths(geometry:any):[number,number][][] {
  if(typeof geometry==='string'){try{return beatPaths(JSON.parse(geometry));}catch{return [];}}
  if(!geometry)return [];
  if(geometry.type==='Feature')return beatPaths(geometry.geometry);
  if(geometry.type==='FeatureCollection')return (geometry.features||[]).flatMap(beatPaths);
  if(geometry.type==='GeometryCollection')return (geometry.geometries||[]).flatMap(beatPaths);
  const lines=geometry.type==='LineString'?[geometry.coordinates]:geometry.type==='MultiLineString'?geometry.coordinates:[];
  return lines.map((line:number[][])=>line.map(p=>validCoordinates(p[1],p[0])).filter(Boolean)).filter((line:any[])=>line.length>0);
}
export function beatColor(key:string):string {
  let hash=0;for(const char of key)hash=(Math.imul(hash,31)+char.charCodeAt(0))>>>0;
  return `hsl(${(hash*137.508%360).toFixed(1)}, 72%, 39%)`;
}
export function beatDetails(asset:MapAsset){
  const paths=beatPaths(asset.geometry),vertices=paths.flat();
  let metres=0;
  const segments:{from:[number,number];to:[number,number];length:number}[]=[];
  const rad=(value:number)=>value*Math.PI/180;
  for(const path of paths)for(let i=1;i<path.length;i++){
    const [a,b]=[path[i-1],path[i]],h=Math.sin(rad(b[0]-a[0])/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(rad(b[1]-a[1])/2)**2;
    const length=6371008.8*2*Math.asin(Math.sqrt(Math.min(1,h)));
    if(length>0)segments.push({from:a,to:b,length});
    metres+=length;
  }
  const registeredPoints=(Array.isArray(asset.points)?asset.points:[]).flatMap((p:any,i:number)=>{
    if(!p||typeof p!=='object')return [];
    const coordinate=validCoordinates(p.lat??p.latitude??p.coordinates?.[1],p.lng??p.longitude??p.lon??p.coordinates?.[0]);
    const photoCount=(asset.pointEvidence||[]).find(e=>e.pointIndex===i)?.photoCount||0;
    return coordinate?[{coordinate,pointIndex:i,label:p.label||p.pointCode||p.code||p.pointName||p.name||`P${i+1}`,photoCount,imageReceived:photoCount>0,source:'registered'}]:[];
  });
  const registeredIndexes=new Set(registeredPoints.map(p=>p.pointIndex));
  const reportedPoints=(asset.pointEvidence||[]).flatMap(e=>{
    if(registeredIndexes.has(e.pointIndex)||e.photoCount<=0)return [];
    const coordinate=validCoordinates(e.latitude,e.longitude);
    return coordinate?[{coordinate,pointIndex:e.pointIndex,label:e.label||`P${e.pointIndex+1}`,photoCount:e.photoCount,imageReceived:true,source:e.coordinateSource==='target'?'reported target':'photo capture'}]:[];
  });
  const points=[...registeredPoints,...reportedPoints].sort((a,b)=>a.pointIndex-b.pointIndex);
  const savedIndexes=new Set(points.map(p=>p.pointIndex));
  const referencePoints=metres>0?Array.from({length:5},(_,pointIndex)=>{
    if(savedIndexes.has(pointIndex))return [];
    const target=metres*pointIndex/4;let travelled=0;
    for(const segment of segments){
      if(target<=travelled+segment.length||segment===segments[segments.length-1]){
        const fraction=Math.max(0,Math.min(1,(target-travelled)/segment.length));
        const coordinate:[number,number]=[segment.from[0]+(segment.to[0]-segment.from[0])*fraction,segment.from[1]+(segment.to[1]-segment.from[1])*fraction];
        return [{coordinate,pointIndex,label:`P${pointIndex+1}`,photoCount:0,imageReceived:false,source:'route reference'}];
      }
      travelled+=segment.length;
    }
    return [];
  }).flat():[];
  const displayPoints=[...points,...referencePoints].sort((a,b)=>a.pointIndex-b.pointIndex);
  return {paths,vertices,registeredPoints,reportedPoints,referencePoints,points,displayPoints,start:vertices[0]||points[0]?.coordinate,end:vertices[vertices.length-1]||points[points.length-1]?.coordinate,
    length:paths.length?(metres>=1000?`${(metres/1000).toFixed(2)} km`:`${Math.round(metres)} m`):'Unavailable'};
}

export function beatHoverDetails(asset:MapAsset):string {
  const detail=beatDetails(asset),coordinate=(p?:[number,number])=>p?p.map(n=>n.toFixed(6)).join(', '):'Unavailable';
  return [asset.name,`Status: ${statusLabel(asset.state)}`,`Length: ${detail.length}`,`Start: ${coordinate(detail.start)}`,`End: ${coordinate(detail.end)}`,
    `Registered points: ${detail.registeredPoints.length}`,`Reported image locations: ${detail.reportedPoints.length}`,`Points with images (selected date): ${detail.points.filter(p=>p.imageReceived).length}`,
    detail.referencePoints.length?`Route reference points: ${detail.referencePoints.length} (display only; not registered)`:'',
    ...detail.displayPoints.map(p=>`${p.label}: ${coordinate(p.coordinate)} — ${p.source} — ${p.source==='route reference'?'No saved location':p.imageReceived?`${p.photoCount} image(s) received`:'No image received'}`),
    asset.zoneName?`Zone: ${asset.zoneName}`:'',asset.wardName?`Ward: ${asset.wardName}`:'',
    asset.address?`Address: ${asset.address}`:'',asset.totalSegments!=null?`Segments reported: ${asset.reportedSegments||0} / ${asset.totalSegments}`:'',
    asset.supervisors?.length?`Darogas: ${asset.supervisors.map(p=>p.name).filter(Boolean).join(', ')}`:'',
    asset.employees?.length?`Employees: ${asset.employees.map(p=>p.name).filter(Boolean).join(', ')}`:''].filter(Boolean).join('\n');
}
