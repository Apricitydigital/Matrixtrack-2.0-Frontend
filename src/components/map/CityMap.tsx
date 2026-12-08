import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Crosshair,Expand,MapPin} from 'lucide-react';
import {geometryPoints,UNCOVERED_ROAD_COLOR,type BoundaryShadeMode,type MapAsset,type UncoveredRoad} from '../../services/operationsMap';
import {loadGoogleMaps,GOOGLE_MAPS_AUTH_ERROR} from '../../services/googleMaps';
import {fitGoogleMap,mapEntries,renderGoogleMap,type MapBoundary} from '../../services/googleMapRenderer';
import {FallbackCityMap} from './FallbackCityMap';
import {beatDetails} from '../../services/beatMap';
export type {MapBoundary} from '../../services/googleMapRenderer';
const NO_BOUNDARIES:MapBoundary[]=[];const NO_UNCOVERED_ROADS:UncoveredRoad[]=[];const NO_DRAFT_POINTS:[number,number][]=[];

export function CityMap({assets,selected,onSelect,compact=false,boundaries=NO_BOUNDARIES,focusAssets=false,uncoveredRoads=NO_UNCOVERED_ROADS,canManageUncoveredRoads=false,onRemoveUncoveredRoad,drawingRoad=false,draftRoadPoints=NO_DRAFT_POINTS,onAddDraftPoint,selectedBoundaryId='',onSelectBoundary,boundaryShadeMode='auto',showBoundaryLabels=false,spotlightBoundary=false}:{assets:MapAsset[];selected?:string;onSelect:(asset:MapAsset)=>void;compact?:boolean;boundaries?:MapBoundary[];focusAssets?:boolean;uncoveredRoads?:UncoveredRoad[];canManageUncoveredRoads?:boolean;onRemoveUncoveredRoad?:(id:string)=>void|Promise<void>;drawingRoad?:boolean;draftRoadPoints?:[number,number][];onAddDraftPoint?:(point:[number,number])=>void;selectedBoundaryId?:string;onSelectBoundary?:(boundary:MapBoundary)=>void;boundaryShadeMode?:BoundaryShadeMode;showBoundaryLabels?:boolean;spotlightBoundary?:boolean}){
  const host=useRef<HTMLDivElement>(null),map=useRef<google.maps.Map|null>(null),library=useRef<typeof google.maps|null>(null),onPick=useRef(onSelect),onRemoveRef=useRef(onRemoveUncoveredRoad),onAddDraftRef=useRef(onAddDraftPoint),onBoundaryPick=useRef(onSelectBoundary);
  const [ready,setReady]=useState(false),[error,setError]=useState('');
  const entries=useMemo(()=>mapEntries(assets),[assets]);onPick.current=onSelect;onRemoveRef.current=onRemoveUncoveredRoad;onAddDraftRef.current=onAddDraftPoint;onBoundaryPick.current=onSelectBoundary;
  const scene=useRef<ReturnType<typeof renderGoogleMap>|null>(null);
  useEffect(()=>{
    if(!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim())return;
    let active=true,observer:ResizeObserver|undefined,frame=0,instance:google.maps.Map|undefined;
    setReady(false);setError('');
    const authError=()=>{if(active)setError('Google Maps could not be authorized. Please contact your administrator.');};window.addEventListener(GOOGLE_MAPS_AUTH_ERROR,authError);
    loadGoogleMaps().then(maps=>{
      if(!active||!host.current)return;library.current=maps;
      instance=new maps.Map(host.current,{center:{lat:22.5,lng:79},zoom:5,maxZoom:19,mapTypeId:'roadmap',mapTypeControl:!compact,streetViewControl:false,fullscreenControl:false,zoomControl:!compact,gestureHandling:compact?'none':'greedy',clickableIcons:false});map.current=instance;
      observer=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(active&&instance){const center=instance.getCenter();maps.event.trigger(instance,'resize');if(center)instance.setCenter(center);}});});observer.observe(host.current);setReady(true);
    }).catch(e=>{if(active)setError(e instanceof Error?e.message:'Google Maps could not be opened. Please refresh.');});
    return()=>{active=false;cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener(GOOGLE_MAPS_AUTH_ERROR,authError);if(instance)library.current?.event.clearInstanceListeners(instance);map.current=null;host.current?.replaceChildren();};
  },[compact]);
  useEffect(()=>{
    if(!ready||!library.current||!map.current)return;
    const rendered=renderGoogleMap(library.current,map.current,entries,boundaries,asset=>onPick.current(asset),compact,focusAssets,undefined,{shadeMode:boundaryShadeMode,showLabels:showBoundaryLabels,spotlight:spotlightBoundary});scene.current=rendered;
    return ()=>{rendered();scene.current=null;};
  },[entries,boundaries,ready,compact,focusAssets]);
  useEffect(()=>{
    if(!ready||!scene.current)return;
    scene.current.setBoundaryOptions({shadeMode:boundaryShadeMode,showLabels:showBoundaryLabels,spotlight:spotlightBoundary});
  },[boundaryShadeMode,showBoundaryLabels,spotlightBoundary,ready,entries,boundaries,compact,focusAssets]);
  useEffect(()=>{
    if(!ready||!scene.current)return;
    scene.current.setUncoveredRoads(uncoveredRoads,{canRemove:canManageUncoveredRoads,onRemove:id=>onRemoveRef.current?.(id)});
  },[uncoveredRoads,canManageUncoveredRoads,ready,entries,boundaries,compact,focusAssets]);
  useEffect(()=>{
    const instance=map.current,maps=library.current;if(!ready||!instance||!maps)return;
    scene.current?.setInteractive(!drawingRoad);
    instance.setOptions({draggableCursor:drawingRoad?'crosshair':undefined});
    const listeners:google.maps.MapsEventListener[]=[];
    let draftLine:google.maps.Polyline|null=null;
    const dots:google.maps.OverlayView[]=[];
    if(drawingRoad){
      listeners.push(instance.addListener('click',(event:google.maps.MapMouseEvent)=>{
        if(event.latLng)onAddDraftRef.current?.([event.latLng.lat(),event.latLng.lng()]);
      }));
    }
    if(draftRoadPoints.length){
      draftLine=new maps.Polyline({map:instance,path:draftRoadPoints.map(p=>({lat:p[0],lng:p[1]})),strokeColor:UNCOVERED_ROAD_COLOR,strokeWeight:5,strokeOpacity:0.95,zIndex:20,clickable:false});
      class DraftDot extends maps.OverlayView{
        private el=document.createElement('span');
        constructor(private pt:[number,number]){super();this.el.className='map-road-draft-dot';this.setMap(instance);}
        onAdd(){this.getPanes()?.overlayMouseTarget.appendChild(this.el);}
        draw(){const px=this.getProjection()?.fromLatLngToDivPixel(new maps.LatLng(this.pt[0],this.pt[1]));if(px){this.el.style.left=`${px.x}px`;this.el.style.top=`${px.y}px`;}}
        onRemove(){this.el.remove();}
      }
      for(const pt of draftRoadPoints)dots.push(new DraftDot(pt));
    }
    return()=>{listeners.forEach(l=>l.remove());draftLine?.setMap(null);dots.forEach(d=>d.setMap(null));instance.setOptions({draggableCursor:undefined});};
  },[drawingRoad,draftRoadPoints,ready,entries,boundaries,compact,focusAssets]);
  useEffect(()=>{
    if(!ready||!scene.current)return;
    scene.current.selectBoundary(selectedBoundaryId,b=>onBoundaryPick.current?.(b));
    const instance=map.current,maps=library.current,boundary=boundaries.find(b=>b.id===selectedBoundaryId);
    if(!instance||!maps||!boundary)return;
    const pts=geometryPoints(boundary.geometry);
    if(pts.length){const listener=fitGoogleMap(maps,instance,pts,17);return()=>listener?.remove();}
  },[selectedBoundaryId,boundaries,ready]);
  useEffect(()=>{
    scene.current?.select(selected||'');
    const instance=map.current,maps=library.current,entry=entries.find(e=>e.key===selected);if(!ready||!instance||!maps||!entry)return;
    const points=[...(entry.geometry.length?entry.geometry:[entry.point]),...beatDetails(entry.asset).points.map(p=>p.coordinate)];
    const listener=fitGoogleMap(maps,instance,points,17);return ()=>listener?.remove();
  },[selected,ready,entries,boundaries,compact,focusAssets]);
  const fit=()=>{if(map.current&&library.current)fitGoogleMap(library.current,map.current,[...entries.flatMap(e=>e.geometry.length?e.geometry:[e.point]),...boundaries.flatMap(b=>geometryPoints(b.geometry))]);};
  if(!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim())return <FallbackCityMap assets={assets} selected={selected} onSelect={onSelect} compact={compact} boundaries={boundaries} focusAssets={focusAssets} uncoveredRoads={uncoveredRoads} canManageUncoveredRoads={canManageUncoveredRoads} onRemoveUncoveredRoad={onRemoveUncoveredRoad} drawingRoad={drawingRoad} draftRoadPoints={draftRoadPoints} onAddDraftPoint={onAddDraftPoint} selectedBoundaryId={selectedBoundaryId} onSelectBoundary={onSelectBoundary} boundaryShadeMode={boundaryShadeMode} showBoundaryLabels={showBoundaryLabels} spotlightBoundary={spotlightBoundary}/>;
  return <div className={`city-map-frame ${compact?'city-map-compact':''}`}><div ref={host} className="city-map-canvas" role="region" aria-label="Google city map with all module locations"/>{!ready&&!error&&<div className="map-loading"><MapPin size={24}/><span>Opening Google Maps...</span></div>}{error&&<div className="map-loading" role="alert">{error}</div>}{ready&&!error&&<div className="map-floating-controls"><button onClick={fit} title="Fit all locations" aria-label="Fit all locations"><Crosshair size={17}/></button>{!compact&&<button aria-label="Toggle full screen map" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void (host.current?.closest('.map-explorer')||host.current?.parentElement)?.requestFullscreen();}}><Expand size={17}/></button>}</div>}</div>;
}
