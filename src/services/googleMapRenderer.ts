/// <reference types="google.maps" />
import {boundaryAppearance,boundaryCentroid,boundaryColor,boundarySpotlightMask,geometryPoints,shortBoundaryLabel,spotlightMaskOpacity,UNCOVERED_ROAD_COLOR,validCoordinates,type BoundaryShadeMode,type MapAsset,type UncoveredRoad} from './operationsMap';
import {cityFocusPoints,mapClusters} from './mapView';
import {MODULE_LABELS,statusLabel,statusTone} from './presentation';
import {beatDetails,beatHoverDetails} from './beatMap';

export type MapBoundary={id:string;name:string;geometry:any;derived?:boolean;uploadedWardCount?:number;totalWardCount?:number;level?:'zone'|'ward'};
export type MapEntry={key:string;point:[number,number];asset:MapAsset;geometry:[number,number][]};
const tones={red:'#cd626b',yellow:'#c9a04c',green:'#4e9c7e',neutral:'#0891b2'};
const position=(point:[number,number])=>({lat:point[0],lng:point[1]});
export function mapEntries(assets:MapAsset[]):MapEntry[]{
  return assets.flatMap(asset=>{const geometry=geometryPoints(asset.geometry),point=asset.coordinates&&validCoordinates(...asset.coordinates)?asset.coordinates:geometry[Math.floor(geometry.length/2)]||beatDetails(asset).points[0]?.coordinate;return point?[{key:asset.key,point,asset,geometry}]:[];});
}
/** Uploaded geography anchors the initial view; distant asset pins remain available through Fit all. */
export function initialMapFocusPoints(entries:MapEntry[],boundaries:MapBoundary[],focusAssets=false):[number,number][] {
  if(!focusAssets){
    const wards=boundaries.filter(b=>b.level==='ward').flatMap(b=>geometryPoints(b.geometry));
    if(wards.length)return wards;
    const points=boundaries.flatMap(b=>geometryPoints(b.geometry));
    if(points.length)return points;
  }
  return cityFocusPoints(entries);
}
export function fitGoogleMap(maps:typeof google.maps,map:google.maps.Map,points:[number,number][],maxZoom=16){
  if(!points.length)return;
  if(points.every(p=>p[0]===points[0][0]&&p[1]===points[0][1])){map.setCenter(position(points[0]));map.setZoom(maxZoom);return;}
  const bounds=new maps.LatLngBounds();points.forEach(p=>bounds.extend(position(p)));
  const listener=maps.event.addListenerOnce(map,'idle',()=>{if((map.getZoom()||0)>maxZoom)map.setZoom(maxZoom);});
  map.fitBounds(bounds,40);
  return listener;
}
function featureList(geometry:any):any[]{
  if(!geometry)return [];
  if(geometry.type==='FeatureCollection')return geometry.features.flatMap((f:any)=>featureList(f));
  if(geometry.type==='Feature')return featureList(geometry.geometry);
  return [{type:'Feature',properties:{},geometry}];
}
function polygonRings(geometry:any):number[][][]{
  if(geometry?.type==='Polygon')return geometry.coordinates;
  if(geometry?.type==='MultiPolygon')return geometry.coordinates.flat();
  return [];
}

function formatRoadLength(meters?:number):string {
  if(!meters||!Number.isFinite(meters))return 'Unavailable';
  return meters>=1000?`${(meters/1000).toFixed(2)} km`:`${Math.round(meters)} m`;
}

export type UncoveredRenderOptions={roads?:UncoveredRoad[];canRemove?:boolean;onRemove?:(id:string)=>void|Promise<void>;interactive?:boolean};
export type BoundaryRenderOptions={shadeMode?:BoundaryShadeMode;showLabels?:boolean;spotlight?:boolean};

/** Native Google overlays preserve polygon holes, RYG routes, and accessible clustered pins. */
export function renderGoogleMap(maps:typeof google.maps,map:google.maps.Map,entries:MapEntry[],boundaries:MapBoundary[],onSelect:(asset:MapAsset)=>void,compact=false,focusAssets=false,uncoveredOptions?:UncoveredRenderOptions,boundaryOptions?:BoundaryRenderOptions){
  const routes=new maps.Data({map}),borders=new maps.Data({map}),uncovered=new maps.Data({map}),tooltip=new maps.InfoWindow({disableAutoPan:true}),picker=new maps.InfoWindow();
  const listeners:google.maps.MapsEventListener[]=[],dashes:google.maps.Polyline[]=[],halos:google.maps.Polyline[]=[];
  const byKey=new Map(entries.map(e=>[e.key,e.asset]));
  let selectedKey='';
  let selectedBoundaryId='';
  let hoveredBoundaryId='';
  let onSelectBoundary:((boundary:MapBoundary)=>void)|undefined;
  let interactive=uncoveredOptions?.interactive??true;
  let shadeMode:BoundaryShadeMode=boundaryOptions?.shadeMode??'auto';
  let showLabels=!!boundaryOptions?.showLabels;
  let spotlight=!!boundaryOptions?.spotlight;
  const hasWards=boundaries.some(b=>b.level==='ward');
  const routeStyle=(feature:google.maps.Data.Feature)=>{const color=feature.getProperty('color') as string,active=feature.getProperty('assetKey')===selectedKey;return {strokeColor:active?'#2563eb':color,fillColor:active?'#2563eb':color,strokeWeight:active?9:4,strokeOpacity:active||!selectedKey?1:.35,fillOpacity:active?.28:.16,zIndex:active?10:3,clickable:interactive};};
  routes.setStyle(routeStyle);
  for(const entry of entries){
    try{for(const feature of routes.addGeoJson({type:'FeatureCollection',features:featureList(entry.asset.geometry)})){feature.setProperty('assetKey',entry.key);feature.setProperty('color',tones[statusTone(entry.asset.state)]);}}catch{/* A malformed route must not hide its location pin. */}
  }
  listeners.push(routes.addListener('click',(event:google.maps.Data.MouseEvent)=>{const asset=byKey.get(event.feature.getProperty('assetKey') as string);if(asset)onSelect(asset);}));
  const tip=(label:string,where:google.maps.LatLng|null)=>{if(!where)return;const text=document.createElement('span');text.className='beat-hover-details';text.textContent=label;tooltip.setContent(text);tooltip.setPosition(where);tooltip.open({map,shouldFocus:false});};
  listeners.push(routes.addListener('mouseover',(event:google.maps.Data.MouseEvent)=>{const key=event.feature.getProperty('assetKey') as string,asset=byKey.get(key);if(key===selectedKey&&asset?.module==='sweeping')tip(beatHoverDetails(asset),event.latLng);}),routes.addListener('mouseout',()=>tooltip.close()));
  const borderStyle=(feature:google.maps.Data.Feature)=>{
    const boundaryId=feature.getProperty('boundaryId') as string;
    const active=!!selectedBoundaryId&&boundaryId===selectedBoundaryId;
    const hovered=!!hoveredBoundaryId&&boundaryId===hoveredBoundaryId;
    return {...boundaryAppearance({color:feature.getProperty('color') as string,level:feature.getProperty('level') as 'zone'|'ward'|undefined,derived:!!feature.getProperty('derived'),active,hovered,hasWards,shadeMode,spotlight}),clickable:interactive};
  };
  borders.setStyle(borderStyle);
  const boundaryById=new Map<string,MapBoundary>();
  for(const boundary of boundaries){
    boundaryById.set(boundary.id,boundary);
    const color=boundaryColor(boundary.id),label=boundary.name+(boundary.derived?` (from ${boundary.uploadedWardCount}/${boundary.totalWardCount} wards)`:'');
    for(const feature of borders.addGeoJson({type:'FeatureCollection',features:featureList(boundary.geometry)})){feature.setProperty('boundaryId',boundary.id);feature.setProperty('color',color);feature.setProperty('label',label);feature.setProperty('derived',!!boundary.derived);feature.setProperty('level',boundary.level);}
    if(boundary.derived)for(const ring of polygonRings(boundary.geometry)){
      const line=new maps.Polyline({map,path:ring.map(p=>({lat:p[1],lng:p[0]})),strokeOpacity:0,zIndex:2,icons:[{icon:{path:'M 0,-1 0,1',strokeColor:color,strokeWeight:3,strokeOpacity:1,scale:3},offset:'0',repeat:'12px'}]});
      dashes.push(line);listeners.push(line.addListener('mouseover',(event:google.maps.MapMouseEvent)=>tip(label,event.latLng)),line.addListener('mouseout',()=>tooltip.close()));
    }
  }
  listeners.push(
    borders.addListener('mouseover',(event:google.maps.Data.MouseEvent)=>{hoveredBoundaryId=event.feature.getProperty('boundaryId') as string;borders.setStyle(borderStyle);tip(event.feature.getProperty('label') as string,event.latLng);}),
    borders.addListener('mouseout',()=>{if(hoveredBoundaryId){hoveredBoundaryId='';borders.setStyle(borderStyle);}tooltip.close();}),
    borders.addListener('click',(event:google.maps.Data.MouseEvent)=>{const b=boundaryById.get(event.feature.getProperty('boundaryId') as string);if(b&&onSelectBoundary)onSelectBoundary(b);})
  );

  let uncoveredFeatures:google.maps.Data.Feature[]=[],uncoveredById=new Map<string,UncoveredRoad>();
  let canRemoveUncovered=!!uncoveredOptions?.canRemove,onRemoveUncovered=uncoveredOptions?.onRemove;
  const uncoveredStyle=()=>({strokeColor:UNCOVERED_ROAD_COLOR,strokeWeight:4,strokeOpacity:.9,zIndex:2,clickable:interactive});
  uncovered.setStyle(uncoveredStyle);
  const setUncoveredRoads=(roads:UncoveredRoad[],opts?:{canRemove?:boolean;onRemove?:(id:string)=>void|Promise<void>})=>{
    if(opts&&'canRemove' in opts)canRemoveUncovered=!!opts.canRemove;
    if(opts&&'onRemove' in opts)onRemoveUncovered=opts.onRemove;
    uncoveredFeatures.forEach(f=>{if(typeof (uncovered as any).remove==='function')uncovered.remove(f);});
    uncoveredFeatures=[];uncoveredById=new Map();tooltip.close();
    for(const road of roads){
      uncoveredById.set(road.id,road);
      try{for(const feature of uncovered.addGeoJson({type:'FeatureCollection',features:featureList(road.geometry)})){feature.setProperty('roadId',road.id);uncoveredFeatures.push(feature);}}catch{/* Ignore malformed road geometry. */}
    }
  };
  if(uncoveredOptions?.roads?.length)setUncoveredRoads(uncoveredOptions.roads);
  listeners.push(
    uncovered.addListener('mouseover',(event:google.maps.Data.MouseEvent)=>{const road=uncoveredById.get(event.feature.getProperty('roadId') as string);if(!road)return;const typeText=road.roadType?road.roadType.replaceAll('_',' '):'road';tip(`${road.name||'Unnamed Road'} (${typeText}, ${formatRoadLength(road.lengthMeters)})`,event.latLng);}),
    uncovered.addListener('mouseout',()=>tooltip.close()),
    uncovered.addListener('click',(event:google.maps.Data.MouseEvent)=>{
      const road=uncoveredById.get(event.feature.getProperty('roadId') as string);if(!road)return;
      const firstPt=geometryPoints(road.geometry)[0];const where=event.latLng||(firstPt?new maps.LatLng(...firstPt):null);if(!where)return;
      const box=document.createElement('div');box.className='uncovered-road-popup';
      const title=document.createElement('strong');title.textContent=road.name||(road.source==='ADMIN_MANUAL'?'Manual Uncovered Road':'Unnamed Road');box.appendChild(title);
      const meta=document.createElement('small');const typeText=road.roadType?road.roadType.replaceAll('_',' '):'road';const srcText=road.source==='ADMIN_MANUAL'?'Admin manual':'OSM';meta.textContent=`${typeText} · ${formatRoadLength(road.lengthMeters)} · ${srcText}`;box.appendChild(meta);
      if(canRemoveUncovered&&onRemoveUncovered){
        const btn=document.createElement('button');btn.type='button';btn.className='uncovered-road-remove';btn.textContent='Remove from map';
        btn.onclick=()=>{btn.disabled=true;btn.textContent='Removing...';Promise.resolve(onRemoveUncovered!(road.id)).finally(()=>picker.close());};
        box.appendChild(btn);
      }
      picker.setContent(box);picker.setPosition(where);picker.open({map,shouldFocus:true});
    })
  );

  class Pin extends maps.OverlayView{
    constructor(private point:[number,number],private element:HTMLElement){super();this.setMap(map);}
    onAdd(){this.getPanes()?.overlayMouseTarget.appendChild(this.element);if(this.element.tagName==='BUTTON')maps.OverlayView.preventMapHitsAndGesturesFrom(this.element);}
    draw(){const pixel=this.getProjection()?.fromLatLngToDivPixel(new maps.LatLng(...this.point));if(pixel){this.element.style.left=`${pixel.x}px`;this.element.style.top=`${pixel.y}px`;}}
    onRemove(){this.element.remove();}
  }
  let spotlightLayer:google.maps.Data|null=null;
  const syncSpotlight=()=>{
    halos.forEach(line=>line.setMap(null));halos.length=0;
    if(spotlightLayer){spotlightLayer.setMap(null);spotlightLayer=null;}
    if(!spotlight||!boundaries.length)return;
    const maskGeom=boundarySpotlightMask(boundaries.map(b=>b.geometry));
    if(maskGeom){
      spotlightLayer=new maps.Data({map});
      spotlightLayer.setStyle(()=>({fillColor:'#0f172a',fillOpacity:spotlightMaskOpacity(shadeMode),strokeWeight:0,strokeOpacity:0,zIndex:0,clickable:false}));
      spotlightLayer.addGeoJson({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:maskGeom}]});
    }
    for(const boundary of boundaries){
      for(const ring of polygonRings(boundary.geometry)){
        halos.push(new maps.Polyline({map,path:ring.map(p=>({lat:p[1],lng:p[0]})),strokeColor:'#ffffff',strokeWeight:7,strokeOpacity:0.85,zIndex:1,clickable:false}));
      }
    }
  };
  syncSpotlight();
  let pins:Pin[]=[];
  let beatPins:Pin[]=[];
  let boundaryLabels:Pin[]=[];
  const renderBoundaryLabels=()=>{
    boundaryLabels.forEach(pin=>pin.setMap(null));boundaryLabels=[];
    if(!showLabels||compact)return;
    const zoom=map.getZoom()||12;
    if(boundaries.length>15&&zoom<11)return;
    for(const boundary of boundaries){
      if(hasWards&&boundary.level==='zone')continue;
      const center=boundaryCentroid(boundary.geometry);
      if(!center)continue;
      const badge=document.createElement('span');
      badge.className='boundary-map-label';
      badge.style.setProperty('--boundary-color',boundaryColor(boundary.id));
      badge.textContent=shortBoundaryLabel(boundary.name);
      boundaryLabels.push(new Pin(center,badge));
    }
  };
  const renderBeatPins=()=>{
    beatPins.forEach(pin=>pin.setMap(null));beatPins=[];
    if(compact)return;
    for(const entry of entries.filter(e=>e.asset.module==='sweeping'&&e.key===selectedKey)){
      const detail=beatDetails(entry.asset),active=true,color='#2563eb';
      const add=(point:[number,number],label:string,kind:string,title:string)=>{
        const button=document.createElement('button');button.type='button';button.className=`google-map-pin beat-map-label ${kind}${active?' is-selected':''}`;
        button.style.setProperty('--beat-color',color);button.textContent=label;button.title=title;button.setAttribute('aria-label',title);button.setAttribute('aria-pressed',String(active));button.onclick=()=>onSelect(entry.asset);
        const show=()=>tip(`${title}\n\n${beatHoverDetails(entry.asset)}`,new maps.LatLng(...point));
        button.onmouseenter=show;button.onfocus=show;button.onmouseleave=()=>tooltip.close();button.onblur=()=>tooltip.close();
        beatPins.push(new Pin(point,button));
      };
      for(const p of detail.displayPoints)add(p.coordinate,`${p.label}${p.imageReceived?' ✓':''}`,`beat-inspection-point${p.source==='route reference'?' beat-reference-point':''}${p.imageReceived?' has-image':''}`,`${entry.asset.name}: ${p.label} (${p.source})${p.source==='route reference'?' — Display only; no saved inspection location':p.imageReceived?` — ${p.photoCount} image(s) received`:' — No image received'} (${p.coordinate.map(n=>n.toFixed(6)).join(', ')})`);
      if(detail.start)add(detail.start,'Start','beat-endpoint',`${entry.asset.name}: Start point (${detail.start.map(n=>n.toFixed(6)).join(', ')})`);
      if(detail.end)add(detail.end,'End','beat-endpoint beat-end',`${entry.asset.name}: End point (${detail.end.map(n=>n.toFixed(6)).join(', ')})`);
    }
  };
  const renderPins=()=>{
    const projection=map.getProjection();if(!projection)return;
    pins.forEach(pin=>pin.setMap(null));pins=[];
    const zoom=map.getZoom()||5,scale=2**zoom;
    const clusters=mapClusters(entries,point=>{const pixel=projection.fromLatLngToPoint(new maps.LatLng(...point))!;return {x:pixel.x*scale,y:pixel.y*scale};},compact?46:48);
    for(const cluster of clusters){
      const first=cluster[0],point:[number,number]=[cluster.reduce((n,e)=>n+e.point[0],0)/cluster.length,cluster.reduce((n,e)=>n+e.point[1],0)/cluster.length];
      const button=document.createElement('button');button.type='button';button.className=`google-map-pin ${cluster.length===1?'module-map-marker':'city-cluster-marker'}`;
      button.dataset.locationCount=String(cluster.length);button.dataset.mapZoom=String(zoom);const span=document.createElement('span');button.appendChild(span);
      if(cluster.length===1){
        const a=first.asset;span.style.setProperty('--pin-color',tones[statusTone(a.state)]);span.textContent={sweeping:'S',toilets:'T',litter_bins:'B',nala:'N',ctu_gvp:'G'}[a.module]||'?';
        button.title=`${a.name} / ${MODULE_LABELS[a.module]} / ${statusLabel(a.state)}`;button.onclick=()=>onSelect(a);
      }else{
        const counts={red:0,yellow:0,green:0,neutral:0};cluster.forEach(e=>counts[statusTone(e.asset.state)]++);
        let angle=0;const segments=(Object.keys(counts) as (keyof typeof counts)[]).filter(t=>counts[t]).map(t=>{const start=angle;angle+=counts[t]/cluster.length*360;return `${tones[t]} ${start}deg ${angle}deg`;});
        span.style.setProperty('--cluster-color',segments.length===1?tones[statusTone(first.asset.state)]:`conic-gradient(${segments.join(',')})`);
        const number=document.createElement('b');number.textContent=String(cluster.length);span.appendChild(number);
        const labels={red:'Attention required',yellow:'Pending',green:'Approved',neutral:'Not reported'};
        button.title=`${cluster.length} locations. `+(Object.keys(counts) as (keyof typeof counts)[]).filter(t=>counts[t]).map(t=>`${labels[t]}: ${counts[t]}`).join(', ');
        button.onclick=()=>{
          if(zoom<18&&cluster.some(e=>e.point[0]!==first.point[0]||e.point[1]!==first.point[1])){const listener=fitGoogleMap(maps,map,cluster.map(e=>e.point),18);if(listener)listeners.push(listener);return;}
          const box=document.createElement('div');box.className='map-overlap-picker';const title=document.createElement('strong');title.textContent=`${cluster.length} locations in this area`;box.appendChild(title);
          const select=document.createElement('select');select.size=Math.min(7,cluster.length);select.setAttribute('aria-label','Choose overlapping location');cluster.forEach((entry,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=`${entry.asset.name} / ${MODULE_LABELS[entry.asset.module]}`;select.appendChild(option);});select.value='0';box.appendChild(select);
          const view=document.createElement('button');view.type='button';view.textContent='View location';view.onclick=()=>{onSelect(cluster[Number(select.value)].asset);picker.close();};box.appendChild(view);
          picker.setContent(box);picker.setPosition(position(point));picker.open({map,shouldFocus:true});
        };
      }
      button.setAttribute('aria-label',button.title);pins.push(new Pin(point,button));
    }
  };
  renderPins();renderBeatPins();renderBoundaryLabels();listeners.push(map.addListener('zoom_changed',()=>{renderPins();renderBoundaryLabels();}),maps.event.addListenerOnce(map,'idle',()=>{renderPins();renderBoundaryLabels();}));
  const focus=initialMapFocusPoints(entries,boundaries,focusAssets);
  const fitListener=fitGoogleMap(maps,map,focus,15);if(fitListener)listeners.push(fitListener);
  return Object.assign(()=>{listeners.forEach(listener=>listener.remove());[...pins,...beatPins,...boundaryLabels].forEach(pin=>pin.setMap(null));dashes.forEach(line=>line.setMap(null));halos.forEach(line=>line.setMap(null));spotlightLayer?.setMap(null);routes.setMap(null);borders.setMap(null);uncovered.setMap(null);tooltip.close();picker.close();},
    {select:(key:string)=>{selectedKey=key;tooltip.close();routes.setStyle(routeStyle);renderBeatPins();},selectBoundary:(id:string,handler?:(boundary:MapBoundary)=>void)=>{selectedBoundaryId=id;onSelectBoundary=handler;borders.setStyle(borderStyle);},setUncoveredRoads,setBoundaryOptions:(opts:BoundaryRenderOptions)=>{if(opts.shadeMode!==undefined)shadeMode=opts.shadeMode;if(opts.showLabels!==undefined)showLabels=opts.showLabels;if(opts.spotlight!==undefined)spotlight=opts.spotlight;borders.setStyle(borderStyle);syncSpotlight();renderBoundaryLabels();},setInteractive:(value:boolean)=>{interactive=value;routes.setStyle(routeStyle);borders.setStyle(borderStyle);uncovered.setStyle(uncoveredStyle);}});
}
