import React,{useEffect,useMemo,useState} from 'react';
import {api,clearReadCache} from '../../services/api';
import {assertCityAdmin,validateKml} from '../../services/citySetup';
import {Modal} from '../../components/common/Modal';
import {CityMap} from '../../components/map/CityMap';

type Node={id:string;parentId:string|null;level:'ZONE'|'WARD';name:string;displayName?:string;boundaryName?:string;boundary:any};
type Row={sourceIndex:number;name:string;geometry:any;nodeId:string;zoneId:string;include:boolean;replace:boolean};

export function BoundaryUpload({cityId,onClose}:{cityId:string;onClose:()=>void}){
  const [nodes,setNodes]=useState<Node[]>([]),[rows,setRows]=useState<Row[]>([]),[file,setFile]=useState<File|null>(null);
  const [kind,setKind]=useState<'WARD'|'ZONE'>('WARD'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[focused,setFocused]=useState<number|null>(null),[removing,setRemoving]=useState<Node|null>(null);
  const [editing,setEditing]=useState<Node|null>(null),[editZoneId,setEditZoneId]=useState(''),[editTargetId,setEditTargetId]=useState(''),[editName,setEditName]=useState(''),[editMode,setEditMode]=useState<'swap'|'replace'>('swap');
  const [filterZoneId,setFilterZoneId]=useState(''),[filterSearch,setFilterSearch]=useState('');
  const [bulkZoneId,setBulkZoneId]=useState(''),[bulkNodeId,setBulkNodeId]=useState('');

  const refresh=async()=>{clearReadCache();const result=await api<{nodes:Node[]}>('/city/geo/boundaries');setNodes(result.nodes);return result.nodes;};
  useEffect(()=>{let active=true;setBusy(true);api<{nodes:Node[]}>('/city/geo/boundaries').then(d=>{if(active)setNodes(d.nodes);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[cityId]);

  const patch=(index:number,value:Partial<Row>)=>setRows(current=>current.map((r,i)=>i===index?{...r,...value}:r));
  const destinations=useMemo(()=>nodes.filter(n=>n.level===kind),[nodes,kind]);
  const zones=useMemo(()=>nodes.filter(n=>n.level==='ZONE'),[nodes]);
  const zoneLabel=(id:string|null)=>zones.find(z=>z.id===id)?.name||'';
  const nodeLabel=(n:Node)=>`${n.name}${n.displayName&&!n.name.toLowerCase().includes(n.displayName.toLowerCase())?` - ${n.displayName}`:''}`;

  const uploadedNodes=useMemo(()=>destinations.filter(n=>n.boundary&&(!filterZoneId||kind==='ZONE'||n.parentId===filterZoneId)&&(!filterSearch.trim()||`${nodeLabel(n)} ${n.boundaryName||''} ${zoneLabel(n.parentId)}`.toLowerCase().includes(filterSearch.trim().toLowerCase()))),[destinations,filterZoneId,filterSearch,kind,zones]);

  const boundaries=useMemo(()=>rows.length
    ? rows.filter(r=>focused===null?r.include:r.sourceIndex===focused).map(r=>({id:String(r.sourceIndex),name:`${r.sourceIndex}. ${r.name||'Unnamed boundary'}`,geometry:r.geometry}))
    : uploadedNodes.map(n=>({id:n.id,name:`${kind==='WARD'&&zoneLabel(n.parentId)?`${zoneLabel(n.parentId)} · `:''}${nodeLabel(n)}${n.boundaryName?` (${n.boundaryName})`:''}`,geometry:n.boundary})),
  [rows,uploadedNodes,kind,focused,zones]);

  const beginEdit=(node:Node)=>{
    setRemoving(null);setError('');setMessage('');
    setEditing(node);
    setEditZoneId(node.level==='WARD'?(node.parentId||''):'');
    setEditTargetId(node.id);
    setEditName(node.boundaryName||`${node.name} Boundary`);
    setEditMode('swap');
  };

  const run=async(work:()=>Promise<void>)=>{if(busy)return;setBusy(true);setError('');setMessage('');try{assertCityAdmin(cityId);await work();}catch(e){setError(e instanceof Error?e.message:'Unable to save boundaries.');}finally{setBusy(false);}};

  const preview=()=>run(async()=>{
    if(!file)throw new Error('Choose a KML or KMZ file.');validateKml(file);
    const form=new FormData();form.set('kmlFile',file);
    const result=await api<{features:Row[]}>('/city/geo/boundaries/import-preview',{method:'POST',body:form});
    setEditing(null);setBulkZoneId('');setBulkNodeId('');
    setRows(result.features.map(r=>{const matches=destinations.filter(n=>[n.name,n.displayName].some(name=>name?.trim().toLowerCase()===r.name.toLowerCase()));const node=matches.length===1?matches[0]:undefined;return {...r,nodeId:node?.id||'',zoneId:node?.parentId||'',include:true,replace:false};}));setFocused(null);
  });

  const save=()=>run(async()=>{
    const selected=rows.filter(r=>r.include);
    if(!file||!selected.length)throw new Error('Select at least one boundary.');
    if(selected.some(r=>!r.nodeId||!r.name.trim()))throw new Error('Give every selected boundary a name and destination.');
    if(selected.some(r=>nodes.find(n=>n.id===r.nodeId)?.boundary&&!selected.some(o=>o.nodeId===r.nodeId&&o.replace)))throw new Error('Confirm replacement for destinations with an existing boundary.');
    const form=new FormData();form.set('kmlFile',file);form.set('mappings',JSON.stringify(selected.map(({sourceIndex,nodeId,name,replace})=>({sourceIndex,nodeId,name,replace}))));
    const result=await api<{saved:number}>('/city/geo/boundaries/import',{method:'POST',body:form});setRows([]);setFocused(null);setMessage(`${result.saved} boundaries saved.`);
    await refresh().catch(()=>setError('Boundaries were saved, but the list could not refresh. Reopen this window to reload it.'));
  });

  const editTarget=nodes.find(n=>n.id===editTargetId);
  const targetOccupied=Boolean(editing&&editTarget&&editTarget.id!==editing.id&&editTarget.boundary);

  const saveEdit=()=>run(async()=>{
    if(!editing)return;
    if(!editTargetId)throw new Error(`Choose a target ${kind==='WARD'?'Ward':'Zone'}.`);
    const cleanName=editName.trim()||editing.boundaryName||`${editTarget?.name||editing.name} Boundary`;
    const mode=targetOccupied?editMode:'move';
    const result=await api<{updated:boolean;swapped:boolean}>(`/city/geo/boundaries/${encodeURIComponent(editing.id)}`,{
      method:'PATCH',
      body:JSON.stringify({targetNodeId:editTargetId,boundaryName:cleanName,mode})
    });
    const updatedNodes=await refresh();
    const nextNode=updatedNodes.find(n=>n.id===editTargetId)||null;
    setEditing(nextNode);
    if(nextNode){
      setEditZoneId(nextNode.level==='WARD'?(nextNode.parentId||''):'');
      setEditTargetId(nextNode.id);
      setEditName(nextNode.boundaryName||cleanName);
    }
    setMessage(result.swapped
      ? `Swapped boundaries between ${nodeLabel(editing)} and ${editTarget?nodeLabel(editTarget):'target'}.`
      : `Boundary assigned to ${editTarget?nodeLabel(editTarget):'selected destination'}.`);
  });

  return <Modal isOpen onClose={()=>{if(!busy)onClose();}} title="Zone & Ward Boundaries" maxWidth="6xl"><div className="space-y-4">
    <p className="text-sm text-slate-600">Upload one or all Ward boundaries together, or click any existing boundary polygon on the map to reassign its Zone and Ward number. Zone boundaries are automatically combined from uploaded Wards.</p>
    {error&&<p role="alert" className="text-red-700">{error}</p>}{message&&<p role="status" className="text-green-700">{message}</p>}
    <fieldset disabled={busy} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <label className="block text-sm font-medium text-slate-700">Boundary type<select className="workspace-input w-full mt-1" value={kind} onChange={e=>{setKind(e.target.value as 'WARD'|'ZONE');setRows([]);setFocused(null);setRemoving(null);setEditing(null);setFilterZoneId('');}}><option value="WARD">Ward boundaries</option><option value="ZONE">Zone boundaries</option></select></label>
        <label className="block text-sm font-medium text-slate-700">KML / KMZ (up to 10 MB)<input aria-label="Boundary KML file" type="file" accept=".kml,.kmz" className="block mt-1 text-sm" onChange={e=>{setFile(e.target.files?.[0]||null);setRows([]);setFocused(null);setError('');}}/></label>
        <div><button type="button" className="workspace-secondary-button" disabled={!file||busy} onClick={()=>void preview()}>Preview boundaries</button></div>
      </div>

      {!!boundaries.length&&<div className="space-y-2">
        {!rows.length&&<p className="text-xs text-slate-600">Click any boundary polygon on the map (or select one from the list below) to edit its Zone &amp; Ward assignment.</p>}
        <div className="map-explorer"><CityMap assets={[]} onSelect={()=>{}} boundaries={boundaries} boundaryShadeMode="strong" showBoundaryLabels selectedBoundaryId={!rows.length?(editing?.id||''):''} onSelectBoundary={b=>{if(rows.length)return;const node=nodes.find(n=>n.id===b.id);if(node)beginEdit(node);}}/></div>
      </div>}

      {!rows.length&&editing&&<div className="border-2 border-indigo-200 bg-indigo-50/40 rounded-xl p-4 space-y-3" role="region" aria-label="Edit boundary Zone and Ward">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-slate-900">Edit Boundary Assignment</h3>
            <p className="text-xs text-slate-600">Current: <strong>{kind==='WARD'&&zoneLabel(editing.parentId)?`${zoneLabel(editing.parentId)} · `:''}{nodeLabel(editing)}</strong></p>
          </div>
          <button type="button" className="workspace-secondary-button" onClick={()=>setEditing(null)}>Close editor</button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {kind==='WARD'&&<label className="block text-sm">New Zone<select aria-label="Edit boundary zone" className="workspace-input w-full mt-1" value={editZoneId} onChange={e=>{const z=e.target.value;setEditZoneId(z);const first=destinations.find(d=>d.parentId===z);setEditTargetId(first?.id||'');}}><option value="">Choose Zone</option>{zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select></label>}
          <label className="block text-sm">New {kind==='WARD'?'Ward':'Zone'}<select aria-label="Edit boundary destination" className="workspace-input w-full mt-1" value={editTargetId} onChange={e=>setEditTargetId(e.target.value)}><option value="">Choose {kind==='WARD'?'Ward':'Zone'}</option>{destinations.filter(n=>kind==='ZONE'||!editZoneId||n.parentId===editZoneId).map(n=><option key={n.id} value={n.id}>{nodeLabel(n)}{n.id!==editing.id&&n.boundary?' (has boundary)':''}</option>)}</select></label>
          <label className="block text-sm">Boundary label<input aria-label="Edit boundary label" className="workspace-input w-full mt-1" value={editName} maxLength={200} onChange={e=>setEditName(e.target.value)} placeholder="Ward boundary name"/></label>
        </div>
        {targetOccupied&&<div className="flex flex-wrap items-center gap-4 text-sm bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-amber-900">
          <span><strong>{editTarget?nodeLabel(editTarget):'Target'}</strong> already has a boundary:</span>
          <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="radio" name="boundary-reassign-mode" checked={editMode==='swap'} onChange={()=>setEditMode('swap')}/> Swap boundaries</label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="radio" name="boundary-reassign-mode" checked={editMode==='replace'} onChange={()=>setEditMode('replace')}/> Replace target boundary</label>
        </div>}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="workspace-primary-button" disabled={!editTargetId||busy} onClick={()=>void saveEdit()}>Save Zone &amp; Ward</button>
          <button type="button" className="workspace-secondary-button" onClick={()=>setRemoving(editing)}>Delete boundary only</button>
        </div>
      </div>}

      {!!rows.length&&<><p className="text-sm">{rows.filter(r=>r.include).length} / {rows.length} boundaries selected. Multiple polygons assigned to the same {kind==='WARD'?'Ward':'Zone'} will be combined automatically.</p><div className="flex flex-wrap gap-2 items-center"><button type="button" className="workspace-secondary-button" onClick={()=>setFocused(null)}>Show all selected boundaries</button>{rows.length>1&&<div className="flex flex-wrap gap-2 items-center bg-slate-50 border rounded-lg px-3 py-1.5 text-sm"><span className="text-slate-700 font-medium">Assign all selected to one {kind==='WARD'?'Ward':'Zone'}:</span>{kind==='WARD'&&<select aria-label="Bulk zone" className="workspace-input text-sm" value={bulkZoneId} onChange={e=>{setBulkZoneId(e.target.value);setBulkNodeId('');}}><option value="">Choose Zone</option>{zones.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}</select>}<select aria-label="Bulk destination" className="workspace-input text-sm" value={bulkNodeId} onChange={e=>setBulkNodeId(e.target.value)}><option value="">Choose {kind==='WARD'?'Ward':'Zone'}</option>{destinations.filter(n=>kind==='ZONE'||n.parentId===bulkZoneId).map(n=><option key={n.id} value={n.id}>{n.name}{n.displayName?` - ${n.displayName}`:''}</option>)}</select><button type="button" className="workspace-secondary-button" disabled={!bulkNodeId} onClick={()=>{const dest=destinations.find(d=>d.id===bulkNodeId);setRows(curr=>curr.map(r=>r.include?{...r,zoneId:kind==='WARD'?bulkZoneId:r.zoneId,nodeId:bulkNodeId,name:r.name.trim()||(dest?`${dest.name} Boundary`:r.name),replace:Boolean(dest?.boundary)}:r));}}>Apply to all</button></div>}</div>
        <div className="space-y-3 max-h-96 overflow-y-auto">{rows.map((r,index)=>{const target=nodes.find(n=>n.id===r.nodeId);return <div key={r.sourceIndex} className="border rounded-lg p-3 space-y-2">
          <div className="flex gap-3 items-center"><label><input type="checkbox" checked={r.include} onChange={e=>patch(index,{include:e.target.checked})}/> Boundary {r.sourceIndex}</label><button type="button" className="workspace-secondary-button" onClick={()=>setFocused(r.sourceIndex)}>Locate on map</button></div>
          <label className="block">Boundary name<input aria-label={`Boundary ${r.sourceIndex} name`} className="workspace-input w-full" value={r.name} maxLength={200} placeholder="Enter boundary name" onChange={e=>patch(index,{name:e.target.value})}/></label>
          {kind==='WARD'&&<label className="block">Zone<select aria-label={`Boundary ${r.sourceIndex} zone`} className="workspace-input w-full" value={r.zoneId} onChange={e=>patch(index,{zoneId:e.target.value,nodeId:'',replace:false})}><option value="">Choose Zone</option>{zones.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}</select></label>}
          <label className="block">{kind==='WARD'?'Ward':'Zone'} destination<select aria-label={`Boundary ${r.sourceIndex} destination`} className="workspace-input w-full" value={r.nodeId} onChange={e=>patch(index,{nodeId:e.target.value,replace:false})}><option value="">Choose {kind==='WARD'?'Ward':'Zone'}</option>{destinations.filter(n=>kind==='ZONE'||n.parentId===r.zoneId).map(n=><option key={n.id} value={n.id}>{n.name}{n.displayName?` - ${n.displayName}`:''}{n.boundary?' (boundary exists)':''}</option>)}</select></label>
          {target?.boundary&&<label className="block text-amber-800"><input type="checkbox" checked={r.replace} onChange={e=>patch(index,{replace:e.target.checked})}/> Replace this destination’s existing boundary</label>}
        </div>;})}</div><button type="button" className="workspace-primary-button" onClick={()=>void save()}>Save selected boundaries</button></>}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
        <div>
          <h3 className="font-semibold">Uploaded {kind==='WARD'?'Ward':'Zone'} boundaries ({uploadedNodes.length})</h3>
          <p className="text-xs text-slate-600">Select any item to locate &amp; edit its Zone/Ward on the map. Deleting a boundary keeps the Ward, Zone, Beats, assignments and reports.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {kind==='WARD'&&<select aria-label="Filter boundaries by zone" className="workspace-input text-sm" value={filterZoneId} onChange={e=>setFilterZoneId(e.target.value)}><option value="">All Zones</option>{zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select>}
          <input aria-label="Search uploaded boundaries" className="workspace-input text-sm" placeholder="Search ward or label…" value={filterSearch} onChange={e=>setFilterSearch(e.target.value)}/>
        </div>
      </div>

      <div className="space-y-2 max-h-64 overflow-y-auto">{uploadedNodes.map(n=><div key={n.id} className={`flex flex-wrap justify-between items-center gap-3 border rounded p-2 ${editing?.id===n.id?'border-indigo-500 bg-indigo-50/50':''}`}>
        <button type="button" className="text-left flex-1 min-w-[200px]" onClick={()=>beginEdit(n)}>
          <strong className="text-sm text-slate-900">{kind==='WARD'&&zoneLabel(n.parentId)?`${zoneLabel(n.parentId)} · `:''}{nodeLabel(n)}</strong>
          {n.boundaryName&&<span className="text-xs text-slate-500 ml-2">({n.boundaryName})</span>}
        </button>
        <div className="flex gap-2">
          <button type="button" className="workspace-secondary-button" onClick={()=>beginEdit(n)}>Edit Zone / Ward</button>
          <button type="button" className="workspace-secondary-button" onClick={()=>setRemoving(n)}>Delete boundary only</button>
        </div>
      </div>)}{!uploadedNodes.length&&<p className="text-sm text-slate-500">No uploaded boundaries.</p>}</div>
      {removing&&<div className="border border-amber-300 rounded p-3 space-y-3"><p>Delete only the boundary for {removing.name}?</p><button type="button" className="workspace-secondary-button" onClick={()=>setRemoving(null)}>Cancel</button> <button type="button" className="workspace-primary-button" onClick={()=>void run(async()=>{await api(`/city/geo/boundaries/${encodeURIComponent(removing.id)}`,{method:'DELETE'});setRemoving(null);if(editing?.id===removing.id)setEditing(null);setMessage('Boundary deleted. Geography and operational data are preserved.');await refresh().catch(()=>setError('The boundary was deleted, but the list could not refresh. Reopen this window to reload it.'));})}>Confirm delete boundary</button></div>}
    </fieldset>{busy&&<p role="status">Processing boundaries…</p>}
  </div></Modal>;
}
