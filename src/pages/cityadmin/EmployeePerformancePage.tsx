import React, { useEffect, useMemo, useState } from 'react';
import { Search, Users, Route } from 'lucide-react';
import type { City, User, Zone, Ward } from '../../types';
import { Pagination, usePagination } from '../../components/common/Pagination';
import { beatDetails } from '../../services/beatMap';
import { mapAssets, type MapAsset } from '../../services/operationsMap';
import { api } from '../../services/api';
import { matrixStore } from '../../services/store';

export const SWEEPING_BENCHMARK_METERS = 700;
const identityKey=(value:unknown)=>String(value??'').toLowerCase().replace(/[^a-z0-9]/g,'');
const employeeKeys=(employee:User)=>[employee.id,employee.employeeId,employee.name].map(identityKey).filter(Boolean);
const personKeys=(person:any)=>[person?.id,person?.employeeId,person?.name].map(identityKey).filter(Boolean);
const routeLength=(beat:MapAsset)=>{
  const label=beatDetails(beat).length,match=label.match(/^([\d,.]+)\s*(m|km)$/i);
  return {label,meters:match?Number(match[1].replace(/,/g,''))*(match[2].toLowerCase()==='km'?1000:1):null};
};

export function EmployeePerformancePage({city, users, zones, wards, defaultWardId, compact=false}:{city:City;users:User[];zones:Zone[];wards:Ward[];defaultWardId?:string;compact?:boolean}) {
  const [query,setQuery]=useState(''),[zone,setZone]=useState(()=>wards.find(w=>w.id===defaultWardId)?.zoneId||'all'),[ward,setWard]=useState(defaultWardId||'all');
  const [routeBeats,setRouteBeats]=useState<MapAsset[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
  const date=matrixStore.getDateRange().to;
  useEffect(()=>{const controller=new AbortController();setLoading(true);setError('');api(`/city/dashboard/operations-map?${new URLSearchParams({date,cityId:city.id,includePersonnel:'true'})}`,{signal:controller.signal}).then(data=>{if(!controller.signal.aborted)setRouteBeats(mapAssets(data).filter(asset=>asset.module==='sweeping'));}).catch(reason=>{if(!controller.signal.aborted){setError(reason instanceof Error?reason.message:'Beat map data could not be loaded.');setRouteBeats([]);}}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[city.id,date,matrixStore.loadRevision]);
  const zoneRows=zones.filter(z=>z.cityId===city.id), wardRows=wards.filter(w=>w.cityId===city.id&&(zone==='all'||w.zoneId===zone));
  const beatIndex=useMemo(()=>{
    const index=new Map<string,Map<string,MapAsset>>();
    for(const beat of routeBeats)for(const person of beat.employees)for(const key of personKeys(person)){
      const assignments=index.get(key)||new Map<string,MapAsset>();assignments.set(beat.id,beat);index.set(key,assignments);
    }
    return index;
  },[routeBeats]);
  const lengths=useMemo(()=>new Map(routeBeats.map(beat=>[beat.id,routeLength(beat)])),[routeBeats]);
  const rows=useMemo(()=>{
    const employees=users.filter(u=>u.cityId===city.id&&u.role==='EMPLOYEE'&&!u.isDeleted);
    const result=employees.flatMap(employee=>{
      const assignedById=new Map<string,MapAsset>();
      for(const key of employeeKeys(employee))for(const [id,beat] of beatIndex.get(key)||[])assignedById.set(id,beat);
      const assigned=[...assignedById.values()];
      const scoped=assigned.filter(beat=>(zone==='all'||beat.zoneId===zone)&&(ward==='all'||beat.wardId===ward));
      const matchesQuery=(beat?:MapAsset)=>!query||`${employee.name} ${employee.employeeId||''} ${employee.phone||''} ${beat?.name||''}`.toLowerCase().includes(query.toLowerCase());
      if(scoped.length)return scoped.filter(matchesQuery).map(beat=>({employee,beat}));
      return [];
    });
    return result.sort((a,b)=>a.employee.name.localeCompare(b.employee.name)||(a.beat?.name||'').localeCompare(b.beat?.name||''));
  },[users,beatIndex,city.id,zone,ward,query]);
  const paging=usePagination(rows,JSON.stringify([city.id,zone,ward,query]));
  const under=rows.filter(row=>{if(!row.beat)return false;const length=lengths.get(row.beat.id)?.meters;return length!=null&&length<SWEEPING_BENCHMARK_METERS;}).length;
  const employeeCount=new Set(rows.map(row=>row.employee.id)).size;
  return <div className="space-y-5">
    {!compact&&<header><span className="workspace-eyebrow">OPERATIONS &amp; ANALYTICS</span><h1 className="text-2xl font-bold text-slate-900">Employee Performance</h1><p className="text-sm text-slate-500 mt-1">Assigned sweeping beats and their registered lengths. Beats under 700 m are highlighted.</p></header>}
    <section className="grid sm:grid-cols-3 gap-3">
      <article className="workspace-panel p-4"><span className="text-sm text-slate-500">Employees in view</span><strong className="block text-2xl mt-1">{employeeCount}</strong><Users size={17} className="text-slate-400"/></article>
      <article className="workspace-panel p-4"><span className="text-sm text-slate-500">Beats below 700 m</span><strong className="block text-2xl mt-1 text-rose-700">{loading?'…':under.toLocaleString('en-IN')} beats</strong><span className="text-xs text-slate-500">Count of assigned beats whose route length is under 700 m</span></article>
      <article className="workspace-panel p-4"><span className="text-sm text-slate-500">Length benchmark</span><strong className="block text-2xl mt-1">700 m</strong><span className="text-xs text-slate-500">Each assigned beat is checked separately</span></article>
    </section>
    <section className="workspace-panel">
      <div className="p-4 flex flex-wrap items-end gap-3 border-b border-slate-100">
        <label className="relative flex-1 min-w-52"><span className="sr-only">Search employees or beats</span><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input className="workspace-input w-full pl-9" placeholder="Search employee name, ID or beat" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <label className="text-sm">Zone<select className="workspace-input block mt-1" value={zone} onChange={e=>{setZone(e.target.value);setWard('all')}}><option value="all">All zones</option>{zoneRows.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select></label>
        <label className="text-sm">Ward<select className="workspace-input block mt-1" value={ward} onChange={e=>setWard(e.target.value)}><option value="all">All wards</option>{wardRows.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
      </div>
      {error&&<p className="p-4 text-sm text-rose-700" role="alert">Map beat data unavailable: {error}</p>}
      {loading&&<p className="p-4 text-sm text-slate-500" role="status">Loading assigned beats from City Operations Map…</p>}
      <p className="px-4 pt-3 text-xs text-slate-500">Only employees mapped to a sweeping beat are listed. Choose Ward 54 to see the employees assigned to its uploaded KML beats.</p>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th>Employee</th><th>Module</th><th>Beat</th><th>Zone</th><th>Ward</th><th>Beat length</th><th>Benchmark</th></tr></thead><tbody>{paging.rows.map(({employee,beat},index)=>{const length=beat?lengths.get(beat.id):null;const hasLength=length?.meters!=null;const isShort=hasLength&&length.meters!<SWEEPING_BENCHMARK_METERS;return <tr key={`${employee.id}-${beat?.id||'unassigned'}-${index}`}><td><strong>{employee.name}</strong><small className="block text-slate-500">{employee.employeeId||employee.phone||'ID not recorded'}</small></td><td>{beat&&<span className="inline-flex rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">Sweeping</span>}</td><td>{beat?.name||''}</td><td>{beat?zones.find(item=>item.id===beat.zoneId)?.name||'—':''}</td><td>{beat?wards.find(item=>item.id===beat.wardId)?.name||'—':''}</td><td>{beat&&<span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-semibold ${isShort?'bg-rose-100 text-rose-800 ring-1 ring-rose-200':'bg-slate-50 text-slate-800'}`}><Route size={14}/>{hasLength?length.label:'Unavailable'}</span>}</td><td>{beat&&(!hasLength?'Route geometry unavailable':isShort?<span className="font-semibold text-rose-700">Below 700 m</span>:<span className="font-semibold text-emerald-700">700 m or more</span>)}</td></tr>})}</tbody></table></div>
      {!paging.rows.length&&!loading&&<div className="p-8 text-center text-sm text-slate-500">No employee beat assignments match these filters.</div>}
      <div className="p-4"><Pagination {...paging} noun="employee beat assignments"/></div>
    </section>
  </div>;
}
