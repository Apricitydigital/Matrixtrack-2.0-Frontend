import {useEffect,useMemo,useRef,useState} from 'react';
import type * as Leaflet from 'leaflet';
import {Crosshair,Expand,MapPin} from 'lucide-react';
import {boundaryColor,geometryPoints,type MapAsset} from '../../services/operationsMap';
import {initialMapFocusPoints,mapEntries,type MapBoundary} from '../../services/googleMapRenderer';
import {beatDetails,beatHoverDetails} from '../../services/beatMap';
import {statusTone} from '../../services/presentation';
import {mapClusters} from '../../services/mapView';

const tones={red:'#cd626b',yellow:'#c9a04c',green:'#4e9c7e',neutral:'#91a0ad'};
export function FallbackCityMap({assets,selected,onSelect,compact,boundaries,focusAssets}:{assets:MapAsset[];selected?:string;onSelect:(asset:MapAsset)=>void;compact:boolean;boundaries:MapBoundary[];focusAssets:boolean}){
  const host=useRef<HTMLDivElement>(null),map=useRef<Leaflet.Map|null>(null),library=useRef<typeof Leaflet|null>(null),pick=useRef(onSelect);
  pick.current=onSelect;
  const [ready,setReady]=useState(false),[error,setError]=useState(''),[tileError,setTileError]=useState(false);
  const entries=useMemo(()=>mapEntries(assets),[assets]);
  const fit=(points:[number,number][],maxZoom=16)=>{if(map.current&&library.current&&points.length)map.current.fitBounds(library.current.latLngBounds(points),{padding:[40,40],maxZoom});};
  useEffect(()=>{
    let active=true,observer:ResizeObserver|undefined,frame=0,instance:Leaflet.Map|undefined;
    setReady(false);setError('');setTileError(false);
    Promise.all([import('leaflet'),import('leaflet/dist/leaflet.css')]).then(([L])=>{
      if(!active||!host.current)return;
      library.current=L;
      instance=L.map(host.current,{zoomControl:!compact,scrollWheelZoom:!compact,dragging:!compact,preferCanvas:true}).setView([22.5,79],5);
      instance.createPane('selected-beat').style.zIndex='450';
      map.current=instance;
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).on('tileerror',()=>{if(active)setTileError(true);}).on('load',()=>{if(active)setTileError(false);}).addTo(instance);
      observer=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>instance?.invalidateSize());});observer.observe(host.current);
      setReady(true);
    }).catch(()=>{if(active)setError('The map could not be opened. Please refresh.');});
    return()=>{active=false;cancelAnimationFrame(frame);observer?.disconnect();instance?.remove();map.current=null;};
  },[compact]);
  useEffect(()=>{
    const L=library.current,instance=map.current;if(!ready||!L||!instance)return;
    const layers=L.layerGroup().addTo(instance),pins=L.layerGroup().addTo(instance);
    const label=(point:[number,number],text:string,kind:string,color:string,asset:MapAsset,description=text)=>{
      const node=document.createElement('button');node.type='button';node.className=`beat-map-label ${kind}${asset.key===selected?' is-selected':''}`;
      node.style.setProperty('--beat-color',color);node.textContent=text;node.title=`${asset.name}: ${description} (${point.map(n=>n.toFixed(6)).join(', ')})`;node.setAttribute('aria-label',node.title);node.setAttribute('aria-pressed',String(asset.key===selected));node.onclick=()=>pick.current(asset);
      const info=document.createElement('div');info.className='beat-hover-details';info.textContent=`${description}\n${point.map(n=>n.toFixed(6)).join(', ')}\n\n${beatHoverDetails(asset)}`;
      const marker=L.marker(point,{icon:L.divIcon({className:'leaflet-beat-label',html:node,iconSize:[0,0],iconAnchor:[0,0]}),zIndexOffset:asset.key===selected?(kind.includes('beat-endpoint')?900:1000):0,keyboard:false}).bindTooltip(info,{direction:'auto',opacity:1,className:'beat-tooltip'}).addTo(layers);
      node.onfocus=()=>marker.openTooltip();node.onblur=()=>marker.closeTooltip();
    };
    for(const boundary of boundaries){try{L.geoJSON(boundary.geometry,{style:{color:boundaryColor(boundary.id),weight:boundary.level==='zone'?4:2,fillOpacity:.04,dashArray:boundary.derived?'8 8':undefined}}).addTo(layers);}catch{/* Keep usable records visible. */}}
    for(const entry of entries){
      const a=entry.asset,active=entry.key===selected,color=active?'#2563eb':tones[statusTone(a.state)],detail=beatDetails(a);
      try{
        if(active)L.geoJSON(a.geometry,{pane:'selected-beat',interactive:false,style:{color:'#fff',weight:14,opacity:1,fillOpacity:0}}).addTo(layers);
        const route=L.geoJSON(a.geometry,{pane:active?'selected-beat':'overlayPane',style:{color,weight:active?9:4,opacity:active||!selected?1:.35,fillOpacity:active?.28:.16}}).on('click',()=>pick.current(a)).addTo(layers);
        if(active&&a.module==='sweeping'){const info=document.createElement('div');info.className='beat-hover-details';info.textContent=beatHoverDetails(a);route.bindTooltip(info,{sticky:true,opacity:1,className:'beat-tooltip'});}
      }catch{/* A malformed route must not hide its pin. */}
      if(a.module!=='sweeping'||compact||!active)continue;
      for(const p of detail.displayPoints)label(p.coordinate,`${p.label}${p.imageReceived?' ✓':''}`,`beat-inspection-point${p.source==='route reference'?' beat-reference-point':''}${p.imageReceived?' has-image':''}`,color,a,`${p.label} (${p.source})${p.source==='route reference'?' — Display only; no saved inspection location':p.imageReceived?` — ${p.photoCount} image(s) received`:' — No image received'}`);
      if(detail.start)label(detail.start,'Start','beat-endpoint',color,a,'Start point');
      if(detail.end)label(detail.end,'End','beat-endpoint beat-end',color,a,'End point');
    }
    const renderPins=()=>{
      pins.clearLayers();
      const clustered=mapClusters(entries,p=>instance.project(p),48);
      for(const cluster of clustered){
        const first=cluster[0],node=document.createElement('span'),point:[number,number]=[cluster.reduce((sum,e)=>sum+e.point[0],0)/cluster.length,cluster.reduce((sum,e)=>sum+e.point[1],0)/cluster.length];
        node.style.setProperty('--pin-color',tones[statusTone(first.asset.state)]);
        node.textContent=cluster.length>1?String(cluster.length):({sweeping:'S',toilets:'T',litter_bins:'B',nala:'N',ctu_gvp:'G'}[first.asset.module]||'?');
        const marker=L.marker(point,{title:cluster.length>1?`${cluster.length} locations`:first.asset.name,icon:L.divIcon({className:cluster.length>1?'city-cluster-marker':'module-map-marker',html:node,iconSize:[32,32],iconAnchor:[16,32]})}).addTo(pins);
        marker.on('click',()=>{
          if(cluster.length===1){pick.current(first.asset);return;}
          if(instance.getZoom()<18&&cluster.some(e=>e.point[0]!==first.point[0]||e.point[1]!==first.point[1])){fit(cluster.map(e=>e.point),18);return;}
          const box=document.createElement('div');box.className='map-overlap-picker';
          const select=document.createElement('select');select.setAttribute('aria-label','Choose overlapping location');cluster.forEach((entry,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=entry.asset.name;select.appendChild(option);});box.appendChild(select);
          const button=document.createElement('button');button.type='button';button.textContent='View location';button.onclick=()=>{pick.current(cluster[Number(select.value)].asset);instance.closePopup();};box.appendChild(button);marker.bindPopup(box).openPopup();
        });
      }
    };
    renderPins();instance.on('zoomend',renderPins);
    return()=>{instance.off('zoomend',renderPins);layers.remove();pins.remove();};
  },[entries,boundaries,selected,compact,ready]);
  useEffect(()=>{if(ready)fit(initialMapFocusPoints(entries,boundaries,focusAssets),15);},[entries,boundaries,focusAssets,ready]);
  useEffect(()=>{if(!ready)return;const entry=entries.find(e=>e.key===selected);if(entry)fit([...(entry.geometry.length?entry.geometry:[entry.point]),...beatDetails(entry.asset).points.map(p=>p.coordinate)],17);},[selected,entries,ready]);
  return <div className={`city-map-frame ${compact?'city-map-compact':''}`}>
    <div ref={host} className="city-map-canvas" role="region" aria-label="City map with beat routes and module locations"/>
    {!ready&&!error&&<div className="map-loading"><MapPin size={24}/><span>Opening map...</span></div>}
    {error&&<div className="map-loading" role="alert">{error}</div>}
    {tileError&&<div className="map-tile-warning" role="status">Map tiles could not load. Check your connection.</div>}
    {ready&&!error&&<div className="map-floating-controls"><button aria-label="Fit all locations" onClick={()=>fit([...entries.flatMap(e=>e.geometry.length?e.geometry:[e.point]),...boundaries.flatMap(b=>geometryPoints(b.geometry))])}><Crosshair size={17}/></button>{!compact&&<button aria-label="Toggle full screen map" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void (host.current?.closest('.map-explorer')||host.current?.parentElement)?.requestFullscreen();}}><Expand size={17}/></button>}</div>}
  </div>;
}
