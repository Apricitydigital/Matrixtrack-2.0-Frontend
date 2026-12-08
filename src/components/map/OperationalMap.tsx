import {FOCUS_SCOPE,focusLabel,matchesZoneChoice,wardFocusPreset} from '../../services/wardFocusPreset';
import { wardsLastAdministrative } from '../../services/wardAvailability';
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Check, Layers3, LoaderCircle, MapPin, Plus, RefreshCw, RotateCcw, Search, ShieldCheck, Undo2, Users, X } from 'lucide-react';
import type { OperationalReport, User } from '../../types';
import { StatusBadge } from '../common/Badge';
import { MODULE_LABELS, ROLE_LABELS, statusTone } from '../../services/presentation';
import { Pagination, usePagination } from '../common/Pagination';
import { CityMap } from './CityMap';
import {BeatMapDetails} from './BeatMapDetails';
import {beatDetails} from '../../services/beatMap';
import { mapAssets, mapAssignedPeople, mapPersonnelTeam, mapAssetHasStaff, scopedMapBoundaries, cityBoundaryGeometries, clipUncoveredRoadsToBoundaries, geometryPoints, validCoordinates, MODULE_COLORS, UNCOVERED_ROAD_COLOR, type BoundaryShadeMode, type MapAsset, type MapTeamRole, type UncoveredRoad } from '../../services/operationsMap';
import { api, writeApi } from '../../services/api';
import { matrixStore } from '../../services/store';
import { formatDate } from '../reports/ReportDocument';
const SHOW_OPERATIONAL_MAP_BOUNDARIES = true;
interface Props {reports:OperationalReport[];onSelectReport:(id:string)=>void;selectedCityName?:string;cityId?:string;currentUser:User;initialBeatId?:string;onConsumeInitialBeat?:()=>void;}
export function OperationalMap({reports,onSelectReport,selectedCityName,cityId,currentUser,initialBeatId,onConsumeInitialBeat}:Props) {
  const [data,setData]=useState<any>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[revision,setRevision]=useState(0),[opening,setOpening]=useState(false),[reportError,setReportError]=useState('');
  const [zone,setZone]=useState(''),[ward,setWard]=useState(''),[modules,setModules]=useState(Object.keys(MODULE_LABELS)),[status,setStatus]=useState('all'),[search,setSearch]=useState(''),[staff,setStaff]=useState(''),[selected,setSelected]=useState('');
  const [peopleView,setPeopleView]=useState<MapTeamRole|null>(null),[staffRole,setStaffRole]=useState<MapTeamRole|''>('');
  const [showUncoveredRoads,setShowUncoveredRoads]=useState(true);
  const [boundaryShadeMode,setBoundaryShadeMode]=useState<BoundaryShadeMode>('auto');
  const [showBoundaryLabels,setShowBoundaryLabels]=useState(true);
  const [drawingRoad,setDrawingRoad]=useState(false),[draftPoints,setDraftPoints]=useState<[number,number][]>([]),[draftName,setDraftName]=useState('');
  const [savingRoad,setSavingRoad]=useState(false),[syncingRoads,setSyncingRoads]=useState(false),[roadNotice,setRoadNotice]=useState(''),[roadError,setRoadError]=useState('');
  const canManageUncoveredRoads=currentUser.role==='CITY_ADMIN'||currentUser.role==='HMS_SUPER_ADMIN';
  const date=matrixStore.getDateRange().to,scope=cityId || currentUser.cityId || '';
  useEffect(()=>{const controller=new AbortController();setLoading(true);setError('');setData(null);setSelected('');setReportError('');const query=new URLSearchParams({date,cityId:scope,includeBoundaries:String(SHOW_OPERATIONAL_MAP_BOUNDARIES),includePersonnel:'true'});api(`/city/dashboard/operations-map?${query}`,{signal:controller.signal}).then(d=>{if(!controller.signal.aborted)setData(d);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[scope,date,revision,matrixStore.loadRevision]);
  const assets=useMemo(()=>data?mapAssets(data):reports.map(r=>({key:r.id,id:r.assetId||r.id,module:r.moduleId,name:r.assetName,state:r.status,zoneId:r.zoneId,wardId:r.wardId,zoneName:'',wardName:matrixStore.getWards().find(w=>w.id===r.wardId)?.name || '',reportId:r.backendId,coordinates:r.coordinates,actors:[],supervisors:[],employees:[]} as MapAsset)),[data,reports]);
  const zones=data?.filters?.zones || matrixStore.getZones(scope),wards=wardsLastAdministrative<any>(data?.filters?.wards || matrixStore.getWards(scope));
  const focus=useMemo(()=>wardFocusPreset(scope,matrixStore.getZones(scope),matrixStore.getWards(scope)),[scope,matrixStore.loadRevision]);
  const focusOn=zone===FOCUS_SCOPE&&!!focus,zoneFilter=focusOn?'':zone;
  const geographyAssets=useMemo(()=>assets.filter(a=>matchesZoneChoice(zone,focus,a.zoneId,a.wardId)&&(!ward||a.wardId===ward)),[assets,zone,ward,focus]);
  const teamAssets=useMemo(()=>geographyAssets.filter(a=>modules.includes(a.module)),[geographyAssets,modules]);
  const directoryAvailable=Array.isArray(data?.personnel);
  const linkedPeople=useMemo(()=>mapAssignedPeople(teamAssets),[teamAssets]);
  const people=useMemo(()=>mapPersonnelTeam(data?.personnel||[],teamAssets,{cityId:scope,zone:zoneFilter,ward,modules,wards,wardIds:focusOn?focus!.wardIds:undefined}),[data,teamAssets,scope,zoneFilter,focusOn,focus,ward,modules,wards]);
  const employees=people.filter(p=>p.role==='EMPLOYEE'),darogas=people.filter(p=>p.role==='SUPERVISOR');
  const selectedPerson=people.find(p=>p.id===staff&&p.role===staffRole);
  const filtered=useMemo(()=>teamAssets.filter(a=>(status==='all'||(status==='not_reported'?a.state==='NOT_REPORTED':statusTone(a.state)===status))&&(!staff||mapAssetHasStaff(a,staff,staffRole))&&(!search||`${a.name} ${a.zoneName} ${a.wardName} ${a.address||''}`.toLowerCase().includes(search.toLowerCase()))),[teamAssets,status,staff,staffRole,search]);
  const staffOptions=useMemo(()=>{const involved=new Set([...teamAssets.flatMap(a=>[...a.actors,...a.supervisors,...a.employees]).map(p=>p.id),...people.map(p=>p.id)]);return (data?.filters?.users||[]).filter((u:any)=>involved.has(u.id));},[data,teamAssets,people]);
  const countsAvailable=!!data&&!loading&&directoryAvailable;
  const locationsAvailable=!!data&&!loading;
  const clearPerson=()=>{setStaff('');setStaffRole('');setSelected('');};
  useEffect(()=>{if(peopleView&&typeof document!=='undefined')document.getElementById('map-team-list')?.scrollIntoView?.({behavior:'smooth',block:'start'});},[peopleView]);
  useEffect(()=>{if(staff&&staffRole&&typeof document!=='undefined')document.getElementById('city-operations-map')?.scrollIntoView?.({behavior:'smooth',block:'start'});},[staff,staffRole]);
  useEffect(()=>{setZone('');setWard('');setStaff('');setStaffRole('');setPeopleView(null);},[scope]);
  useEffect(()=>{if(!initialBeatId||!data||!assets.length)return;const match=assets.find(a=>a.id===initialBeatId&&a.module==='sweeping')||assets.find(a=>a.id===initialBeatId);if(!match)return;setModules(prev=>prev.includes(match.module)?prev:[...prev,match.module]);if(match.zoneId)setZone(match.zoneId);if(match.wardId)setWard(match.wardId);setSelected(match.key);onConsumeInitialBeat?.();},[initialBeatId,data,assets]);
  useEffect(()=>{if(staffRole&&!people.some(p=>p.id===staff&&p.role===staffRole)){setStaff('');setStaffRole('');setSelected('');}},[people,staff,staffRole]);
  const located=useMemo(()=>filtered.filter(a=>(a.coordinates&&validCoordinates(...a.coordinates))||geometryPoints(a.geometry).length||beatDetails(a).points.length),[filtered]);
  const current=filtered.find(a=>a.key===selected),showAssetCard=!!current;const paging=usePagination(filtered,modules.join()+status+staff+staffRole+search+zone+ward+date);
  const teamRows=peopleView==='EMPLOYEE'?employees:darogas;
  const teamPaging=usePagination(teamRows,JSON.stringify([scope,zone,ward,modules,peopleView]));
  const visibleBoundaries=useMemo(()=>SHOW_OPERATIONAL_MAP_BOUNDARIES?scopedMapBoundaries(data,zoneFilter,ward,focusOn?focus:null):[],[data,zoneFilter,focusOn,focus,ward]);
  const filteredUncoveredRoads=useMemo<UncoveredRoad[]>(()=>{
    const raw:UncoveredRoad[]=Array.isArray(data?.uncoveredRoads)?data.uncoveredRoads:[];
    if(!zone&&!ward){
      const cityGeoms=cityBoundaryGeometries(data);
      return cityGeoms.length?clipUncoveredRoadsToBoundaries(raw,cityGeoms):raw;
    }
    const wards=Array.isArray(data?.boundaries?.wards)?data.boundaries.wards:[],zones=Array.isArray(data?.boundaries?.zones)?data.boundaries.zones:[];
    const selectedBoundaryGeoms=ward
      ? wards.filter((b:any)=>b.id===ward&&b.geometry).map((b:any)=>b.geometry)
      : focusOn
        ? wards.filter((b:any)=>focus!.wardIds.includes(b.id)&&b.geometry).map((b:any)=>b.geometry)
        : (()=>{const zg=zones.filter((b:any)=>b.id===zoneFilter&&b.geometry).map((b:any)=>b.geometry);return zg.length?zg:wards.filter((b:any)=>b.zoneId===zoneFilter&&b.geometry).map((b:any)=>b.geometry);})();
    if(selectedBoundaryGeoms.length)return clipUncoveredRoadsToBoundaries(raw,selectedBoundaryGeoms);
    const scopePts=geographyAssets.flatMap(a=>{const pts=geometryPoints(a.geometry);return pts.length?pts:(a.coordinates&&validCoordinates(...a.coordinates)?[a.coordinates]:[]);});
    let minLat=Infinity,maxLat=-Infinity,minLng=Infinity,maxLng=-Infinity;
    for(const [lat,lng] of scopePts){minLat=Math.min(minLat,lat);maxLat=Math.max(maxLat,lat);minLng=Math.min(minLng,lng);maxLng=Math.max(maxLng,lng);}
    const hasBox=scopePts.length>0&&Number.isFinite(minLat);
    return raw.filter(r=>{
      if(r.wardId||r.zoneId)return matchesZoneChoice(zone,focus,r.zoneId||'',r.wardId||'')&&(!ward||r.wardId===ward);
      if(!hasBox)return false;
      const pts=geometryPoints(r.geometry);
      return pts.some(([lat,lng])=>lat>=minLat-0.004&&lat<=maxLat+0.004&&lng>=minLng-0.004&&lng<=maxLng+0.004);
    });
  },[data,zone,zoneFilter,focusOn,ward,focus,geographyAssets]);
  const visibleUncoveredRoads=showUncoveredRoads?filteredUncoveredRoads:[];
  const handleRemoveUncoveredRoad=async(id:string)=>{
    setRoadError('');setRoadNotice('');
    try{
      await writeApi(`/city/uncovered-roads/${id}`,'DELETE');
      setData((prev:any)=>prev?{...prev,uncoveredRoads:(prev.uncoveredRoads||[]).filter((r:UncoveredRoad)=>r.id!==id)}:prev);
      setRoadNotice('Road removed from uncovered map.');
    }catch(e){setRoadError(e instanceof Error?e.message:'Could not remove uncovered road.');}
  };
  const handleSaveDraftRoad=async()=>{
    if(draftPoints.length<2||savingRoad)return;
    setSavingRoad(true);setRoadError('');setRoadNotice('');
    try{
      const res=await writeApi('/city/uncovered-roads','POST',{name:draftName.trim()||undefined,zoneId:zoneFilter||undefined,wardId:ward||undefined,geometry:{type:'LineString',coordinates:draftPoints.map(([lat,lng])=>[lng,lat])}});
      if(res?.road)setData((prev:any)=>prev?{...prev,uncoveredRoads:[...(prev.uncoveredRoads||[]),res.road]}:prev);
      setShowUncoveredRoads(true);setDrawingRoad(false);setDraftPoints([]);setDraftName('');
      setRoadNotice('Uncovered road saved to map.');
    }catch(e){setRoadError(e instanceof Error?e.message:'Could not save uncovered road.');}
    finally{setSavingRoad(false);}
  };
  const handleSyncRoads=async()=>{
    if(syncingRoads)return;
    setSyncingRoads(true);setRoadError('');setRoadNotice('');
    try{
      const syncRes=await writeApi('/city/uncovered-roads/sync','POST',{cityId:scope||undefined,zoneId:zoneFilter||undefined,wardId:ward||undefined});
      const query=new URLSearchParams({date,cityId:scope,includeBoundaries:String(SHOW_OPERATIONAL_MAP_BOUNDARIES),includePersonnel:'true'});
      const refreshed=await api(`/city/dashboard/operations-map?${query}`);
      setData(refreshed);setShowUncoveredRoads(true);
      setRoadNotice(`Synced ${syncRes?.syncedCount??0} OSM roads (${syncRes?.createdCount??0} new).`);
    }catch(e){setRoadError(e instanceof Error?e.message:'Could not sync OSM roads.');}
    finally{setSyncingRoads(false);}
  };
  const selectAsset=(asset:MapAsset)=>{setSelected(asset.key);setReportError('');};
  const openReport=async()=>{if(!current?.reportId||opening)return;setOpening(true);setReportError('');try{const id=await matrixStore.loadOperationalReport(current.module,current.reportId,{name:current.name,zoneId:current.zoneId,wardId:current.wardId});if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{});onSelectReport(id);}catch(e){setReportError(e instanceof Error?e.message:'Report unavailable.');}finally{setOpening(false);}};
  return <section className="commissioner-workspace map-workspace"><div className="page-heading-row"><div><span className="page-eyebrow">LIVE CITY VIEW</span><h1>City Operations Map</h1></div><span className="coverage-pill"><MapPin size={13}/>{located.length} locations</span></div>
    <div className="map-filter-bar"><div className="map-search"><Search size={15}/><input aria-label="Search map locations" placeholder="Find a location…" value={search} onChange={e=>setSearch(e.target.value)}/></div><select aria-label="Map zone" value={zone} onChange={e=>{setZone(e.target.value);setWard('');clearPerson();}}><option value="">All zones</option>{focus&&<option value={FOCUS_SCOPE}>{focusLabel(focus)}</option>}{zones.map((z:any)=><option key={z.id} value={z.id}>{z.name}</option>)}</select><select aria-label="Map ward" value={ward} onChange={e=>{setWard(e.target.value);clearPerson();}}><option value="">All wards</option>{wards.filter((w:any)=>matchesZoneChoice(zone,focus,w.zoneId,w.id)).map((w:any)=><option key={w.id} value={w.id}>{w.name}</option>)}</select><select aria-label="Map status" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All statuses</option><option value="red">Attention required</option><option value="yellow">Pending review</option><option value="green">Approved / action complete</option><option value="not_reported">Not reported</option></select><select aria-label="Map staff" value={staff} onChange={e=>{setStaff(e.target.value);setStaffRole('');setSelected('');}}><option value="">All staff</option>{staffOptions.map((u:any)=><option value={u.id} key={`${u.id}:${u.role}`}>{u.name} · {ROLE_LABELS[u.role] || u.role}</option>)}</select><button className="map-filter-reset" aria-label="Reset map filters" onClick={()=>{setZone('');setWard('');setStaffRole('');setPeopleView(null);setSelected('');setStatus('all');setSearch('');setStaff('');setModules(Object.keys(MODULE_LABELS));setShowUncoveredRoads(true);}}><RotateCcw size={15}/></button></div>
    <div className="map-layer-chips" role="group" aria-label="Visible map modules"><Layers3 size={15}/>{Object.entries(MODULE_LABELS).map(([id,label])=><button key={id} aria-pressed={modules.includes(id)} onClick={()=>{clearPerson();setModules(values=>values.includes(id)?values.filter(v=>v!==id):[...values,id]);}}><i style={{background:MODULE_COLORS[id]}}/>{label}<span>{locationsAvailable?geographyAssets.filter(a=>a.module===id).length:'-'}</span></button>)}<button type="button" aria-pressed={showUncoveredRoads} onClick={()=>setShowUncoveredRoads(v=>!v)}><i style={{background:UNCOVERED_ROAD_COLOR}}/>Uncovered Roads<span>{locationsAvailable?filteredUncoveredRoads.length:'-'}</span></button></div>
    {canManageUncoveredRoads&&<div className="map-admin-toolbar" role="toolbar" aria-label="Uncovered road tools"><button type="button" aria-pressed={drawingRoad} onClick={()=>{setRoadError('');setRoadNotice('');if(drawingRoad){setDrawingRoad(false);setDraftPoints([]);setDraftName('');}else{setShowUncoveredRoads(true);setDrawingRoad(true);}}}><Plus size={14}/>{drawingRoad?'Cancel Drawing':'Draw Uncovered Road'}</button><button type="button" disabled={syncingRoads||loading} onClick={()=>{void handleSyncRoads();}}>{syncingRoads?<LoaderCircle size={14} className="animate-spin"/>:<RefreshCw size={14}/>}{syncingRoads?'Syncing OSM Roads...':'Sync OSM Roads'}</button>{drawingRoad&&<><input aria-label="Uncovered road name" placeholder="Road name (optional)" value={draftName} onChange={e=>setDraftName(e.target.value)}/><small>Click map points ({draftPoints.length} pts)</small>{draftPoints.length>0&&<button type="button" onClick={()=>setDraftPoints(pts=>pts.slice(0,-1))}><Undo2 size={14}/>Undo</button>}<button type="button" className="map-draw-save" disabled={draftPoints.length<2||savingRoad} onClick={()=>{void handleSaveDraftRoad();}}>{savingRoad?<LoaderCircle size={14} className="animate-spin"/>:<Check size={14}/>}{savingRoad?'Saving...':'Save Road'}</button></>}{roadNotice&&<small className="text-emerald-700">{roadNotice}</small>}{roadError&&<small role="alert" className="text-red-700">{roadError}</small>}</div>}
    {error&&<div className="compact-error" role="alert">Some city locations could not be retrieved.<button onClick={()=>setRevision(n=>n+1)}>Retry</button><details><summary>Details</summary>{error}</details></div>}
    <div className="map-team-cards" role="group" aria-label="Assigned map team">
      {([['EMPLOYEE','Employees',employees],['SUPERVISOR','Darogas',darogas]] as const).map(([role,label,members])=><button key={role} className="map-team-card" aria-label={`${label} count`} aria-pressed={peopleView===role} aria-controls="map-team-list" disabled={!countsAvailable} onClick={()=>{setPeopleView(current=>current===role?null:role);clearPerson();}}><Users size={20}/><span><strong>{label}</strong><small>Registered in selected Zone, Ward and modules</small>{countsAvailable&&<small>{members.filter(p=>p.locationKeys.length).length} linked / {members.filter(p=>!p.locationKeys.length).length} without location mapping</small>}{countsAvailable&&linkedPeople.some(p=>p.role===role&&!members.some(m=>m.id===p.id))&&<small>{linkedPeople.filter(p=>p.role===role&&!members.some(m=>m.id===p.id)).length} location-linked outside personnel scope</small>}</span><b>{countsAvailable?members.length:'-'}</b></button>)}
    </div>
    {!loading&&data&&!directoryAvailable&&<p role="alert" className="text-sm text-amber-700">Ward personnel totals could not be loaded. Please refresh.</p>}
    {SHOW_OPERATIONAL_MAP_BOUNDARIES&&<div className="boundary-controls-row"><p className="text-xs text-slate-600">{loading?'Loading boundaries...':visibleBoundaries.length?(ward?`Focused on ${visibleBoundaries[0]?.name||'selected ward'} (outside dimmed for clarity). `:`${visibleBoundaries.filter(b=>b.level==='zone').length} Zone / ${visibleBoundaries.filter(b=>b.level==='ward').length} Ward boundaries. `):'No uploaded boundaries for this selection.'}{visibleBoundaries.filter(b=>b.derived&&b.uploadedWardCount<b.totalWardCount).map(b=>`${b.name}: ${b.uploadedWardCount}/${b.totalWardCount} wards uploaded (partial zone boundary)`).join(' | ')}</p><div className="boundary-shade-group" role="group" aria-label="Boundary shading options"><span>Shade</span>{([['auto','Auto'],['strong','Strong'],['off','Minimal']] as const).map(([mode,label])=><button key={mode} type="button" aria-pressed={boundaryShadeMode===mode} onClick={()=>setBoundaryShadeMode(mode)}>{label}</button>)}<button type="button" aria-pressed={showBoundaryLabels} onClick={()=>setShowBoundaryLabels(v=>!v)}>Ward labels</button></div></div>}
    {selectedPerson&&<div className="map-person-filter" role="status"><span>Showing assignments for <strong>{selectedPerson.name}</strong> / {ROLE_LABELS[selectedPerson.role]}</span>{!selectedPerson.locationKeys.length&&<span>No beat/location mapping for this person in the current selection.</span>}<button className="workspace-secondary-button" onClick={clearPerson}>Clear person filter</button></div>}
    <div id="city-operations-map" className={`map-explorer ${showAssetCard?'has-selection':''}`}><CityMap focusAssets={!!staff} boundaries={visibleBoundaries} boundaryShadeMode={boundaryShadeMode} showBoundaryLabels={showBoundaryLabels} spotlightBoundary={!!ward} assets={located} selected={selected} onSelect={selectAsset} uncoveredRoads={visibleUncoveredRoads} canManageUncoveredRoads={canManageUncoveredRoads} onRemoveUncoveredRoad={handleRemoveUncoveredRoad} drawingRoad={drawingRoad} draftRoadPoints={draftPoints} onAddDraftPoint={pt=>setDraftPoints(prev=>[...prev,pt])}/>{loading&&<div className="map-fetching"><LoaderCircle size={15} className="animate-spin"/>Updating locations</div>}{showAssetCard&&current&&<section className="map-asset-card"><div className="asset-card-top"><span style={{color:MODULE_COLORS[current.module]}}>{MODULE_LABELS[current.module]}</span><button aria-label="Close location details" onClick={()=>setSelected('')}><X size={18}/></button></div><h2>{current.name}</h2><StatusBadge status={current.state}/><BeatMapDetails asset={current}/><dl><div><dt>Zone</dt><dd>{current.zoneName || zones.find((z:any)=>z.id===current.zoneId)?.name || 'Not recorded'}</dd></div><div><dt>Ward</dt><dd>{current.wardName || wards.find((w:any)=>w.id===current.wardId)?.name || 'Not recorded'}</dd></div>{current.address&&<div><dt>Address</dt><dd>{current.address}</dd></div>}{current.totalSegments!=null&&<div><dt>Segments reported</dt><dd>{current.reportedSegments || 0} / {current.totalSegments}</dd></div>}</dl><h3><ShieldCheck size={14}/>Assigned team</h3>{[...current.actors,...current.supervisors.filter(p=>!current.actors.some(a=>a.id===p.id)).map(p=>({...p,role:'SUPERVISOR'})),...current.employees.filter(p=>!current.actors.some(a=>a.id===p.id)).map(p=>({...p,role:'EMPLOYEE'}))].map((actor,i)=><div className="asset-person" key={`${actor.id}-${i}`}><strong>{actor.name || 'Not recorded'}</strong><span>{ROLE_LABELS[actor.role] || actor.role}</span></div>)}{!current.actors.length&&!current.supervisors.length&&!current.employees.length&&<p className="text-xs text-slate-500">No assignment recorded.</p>}{current.workflow?.events?.length>0&&<div className="asset-workflow"><h3>Latest activity</h3>{current.workflow.events.filter((e:any)=>e.completed).map((e:any,i:number)=><div key={e.key || i}><i/><strong>{e.label}</strong><small>{e.actor?.name}{e.at?` · ${formatDate(e.at)}`:''}</small></div>)}</div>}<button disabled={!current.reportId||opening} className="asset-report-button" onClick={()=>{void openReport();}}>{opening?<LoaderCircle className="animate-spin" size={15}/>:<ArrowUpRight size={15}/>} {opening?'Opening report…':current.reportId?'View full inspection report':'No report for this date'}</button>{reportError&&<p role="alert" className="text-xs text-red-700 mt-2">{reportError}</p>}</section>}</div>
    <div className="map-status-key"><small>Select a beat to highlight its route and registered points. Hover over the selected route or a point for details. Green ✓ on a point means an image was received for the selected date.</small><span><i className="bar-green"/>Approved</span><span><i className="bar-yellow"/>Pending</span><span><i className="bar-red"/>Attention required</span><span><i className="bar-neutral"/>Not reported</span><span><i style={{background:UNCOVERED_ROAD_COLOR}}/>Uncovered road</span>{SHOW_OPERATIONAL_MAP_BOUNDARIES&&<span><i style={{background:'linear-gradient(135deg,#ea580c,#16a34a,#7c3aed)'}}/>Ward / Zone boundary</span>}{filtered.length-located.length>0&&<small>{filtered.length-located.length} locations have no coordinates</small>}</div>
    {peopleView&&<section id="map-team-list" className="workspace-panel" aria-label={peopleView==='EMPLOYEE'?'Employees list':'Darogas list'}><div className="workspace-panel-heading"><h2>{peopleView==='EMPLOYEE'?'Employees':'Darogas'}</h2><span className="subtle-chip">{countsAvailable?teamRows.length:'-'}</span><button className="workspace-secondary-button" onClick={()=>{setPeopleView(null);clearPerson();}}>Close list</button></div><p className="text-sm text-slate-600 mb-3">Select a name to show linked locations. Personnel without a beat/location mapping remain listed.</p>{!countsAvailable&&<p role="status">{loading?'Loading assigned team...':'Assigned team unavailable.'}</p>}{countsAvailable&&!teamRows.length&&<p role="status" className="text-sm text-slate-500">No {peopleView==='EMPLOYEE'?'employees':'Darogas'} registered in this selection.</p>}<div className="map-team-list">{teamPaging.rows.map(person=><button key={`${person.role}:${person.id}`} className="map-team-person" aria-label={`Show assignments for ${person.name}`} aria-pressed={person.id===staff&&person.role===staffRole} onClick={()=>{setStaff(person.id);setStaffRole(person.role);setSelected('');setStatus('all');setSearch('');setReportError('');}}><strong>{person.name}</strong><span>{person.locationKeys.length?`${person.locationKeys.length} linked ${modules.length===1&&modules[0]==='sweeping'?'beats':'locations'}`:'No beat/location mapping'}</span><small>{person.modules.map(m=>MODULE_LABELS[m]).join(', ')||'No operational module assignment'}</small></button>)}</div><Pagination {...teamPaging} noun={peopleView==='EMPLOYEE'?'Employees':'Darogas'}/></section>}
    <section className="workspace-panel"><div className="workspace-panel-heading"><h2>Locations</h2><span className="subtle-chip">{filtered.length}</span></div><div className="overflow-x-auto"><table className="w-full text-xs text-left"><thead><tr><th>Location</th><th>Module</th><th>Ward</th><th>Status</th><th>Details</th></tr></thead><tbody>{paging.rows.map(a=><tr key={a.key} className={selected===a.key?'selected-location':''}><td><strong>{a.name}</strong></td><td>{MODULE_LABELS[a.module]}</td><td>{a.wardName || 'Not recorded'}</td><td><StatusBadge status={a.state}/></td><td><button className="report-open-button" onClick={()=>selectAsset(a)}>View location<ArrowUpRight size={13}/></button></td></tr>)}</tbody></table></div><Pagination {...paging} noun="locations"/></section>
  </section>;
}
