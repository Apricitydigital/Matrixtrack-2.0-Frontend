import React, { useEffect, useMemo, useState, useRef } from 'react';
import { FOCUS_SCOPE, focusLabel, matchesZoneChoice, wardFocusPreset } from '../../services/wardFocusPreset';
import { CalendarCheck, CheckCheck, Clock3, Download, Upload, Printer, Search, SlidersHorizontal, Users } from 'lucide-react';
import type { City, Ward, Zone } from '../../types';
import { api } from '../../services/api';
import { attendanceDashboardQuery, withAttendanceAverages } from '../../services/attendanceDashboard';
import { ReceivedDateCalendar, receivedDateLabel, useReceivedPeriod } from '../../components/common/ReceivedDateCalendar';
import { matrixStore } from '../../services/store';
import { Pagination } from '../../components/common/Pagination';
import { StatusBadge } from '../../components/common/Badge';
import { downloadCsv, generateCsv } from '../../services/csv';
import { printElement } from '../../services/print';
import { AttendanceInsights } from './AttendanceInsights';
import { useFilterDismiss } from '../../components/common/FilterPopover';
import { RegisteredAttendance } from './RegisteredAttendance';
const initial={zoneId:'',wardId:'',status:'',search:'',designation:'',officeLocation:'',divisionUnit:'',checkoutState:'',workDurationBucket:''};
const count=(n:any)=>n==null?'?':Number(n).toLocaleString('en-IN',{maximumFractionDigits:0});
const number=(n:any)=>n==null?'—':Number(n).toLocaleString('en-IN',{maximumFractionDigits:1});
export function CommissionerAttendance({city,zones,wards,onUpload}:{city:City;zones:Zone[];wards:Ward[];onUpload?:()=>void}) {
  const [tab,setTab]=useState('overview');
  return <div className="space-y-5"><nav className="attendance-section-tabs" aria-label="Attendance pages"><button aria-current={tab==='overview'?'page':undefined} onClick={()=>setTab('overview')}>Attendance overview</button><button aria-current={tab==='registered'?'page':undefined} onClick={()=>setTab('registered')}>Matched with registered employees</button></nav>{tab==='overview'?<AttendanceOverview key={city.id} city={city} zones={zones} wards={wards} onUpload={onUpload}/>:<RegisteredAttendance key={city.id} city={city} zones={zones} wards={wards}/>}</div>;
}
function AttendanceOverview({city,zones,wards,onUpload}:{city:City;zones:Zone[];wards:Ward[];onUpload?:()=>void}) {
  const area=useRef<HTMLElement>(null);
  const [filters,setFilters]=useState(initial),[query,setQuery]=useState(''),[advanced,setAdvanced]=useState(false);
  const filterPanel=useRef<HTMLElement>(null),filterTrigger=useRef<HTMLButtonElement>(null);
  useFilterDismiss(filterPanel,reason=>{setAdvanced(false);if(reason==='escape')filterTrigger.current?.focus();},advanced);
  const [page,setPage]=useState(1),[size,setSize]=useState(10),[data,setData]=useState<any>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[revision,setRevision]=useState(0);
  const analytics=useRef<{key:string;data:any}|null>(null);
  const period=useReceivedPeriod('attendance',city.id,matrixStore.loadRevision);const {from,to}=period;
  const overviewRange=matrixStore.getDateRange();
  const differentOverviewDates=period.ready&&from&&to&&(from!==overviewRange.from||to!==overviewRange.to);
  useEffect(()=>{if(query===filters.search)return;const timer=setTimeout(()=>{setPage(1);setFilters(f=>({...f,search:query}));},300);return()=>clearTimeout(timer);},[query,filters.search]);
  const change=(key:keyof typeof initial,value:string)=>{setPage(1);setFilters(f=>({...f,[key]:value,...(key==='zoneId'?{wardId:''}:{})}));};
  const focus=useMemo(()=>wardFocusPreset(city.id,zones,wards),[city.id,zones,wards]);
  const scoped=filters.zoneId===FOCUS_SCOPE?(focus?{...filters,zoneId:focus.zoneIds.join(','),wardId:filters.wardId||focus.wardIds.join(',')}:{...filters,zoneId:''}):filters;
  const filterKey=JSON.stringify(scoped);
  useEffect(()=>{setPage(1);},[from,to]);
  useEffect(()=>{if(!period.ready||period.error||!from||!to)return;const c=new AbortController();
    const key=JSON.stringify([city.id,from,to,filterKey,revision,matrixStore.loadRevision]);
    const cached=analytics.current?.key===key?analytics.current.data:null;
    setLoading(true);setError('');setData(cached?{...cached,records:[]}:null);
    const q=attendanceDashboardQuery({cityId:city.id,from,to,page,pageSize:size,filters:scoped});
    if(cached)q.set('view','page');
    (async()=>{
      const result:any=await api(`/city/attendance/dashboard?${q}`,{signal:c.signal});
      let next=cached?{...cached,records:result.records,pagination:result.pagination}:result;
      if(next.summary&&!next.summary.dailyAverages){
        let baseline=next;
        if(scoped.status||scoped.checkoutState||scoped.workDurationBucket){
          const dates=new URLSearchParams(q);['status','checkoutState','workDurationBucket'].forEach(k=>dates.delete(k));dates.set('view','dates');dates.set('page','1');dates.set('pageSize','10');
          baseline=await api(`/city/attendance/dashboard?${dates}`,{signal:c.signal});
        }
        next=withAttendanceAverages(next,baseline);
      }
      if(!c.signal.aborted){analytics.current={key,data:next};setData(next);}
    })().catch(e=>{if(!c.signal.aborted)setError(e.message);}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();
  },[city.id,from,to,page,size,filterKey,revision,matrixStore.loadRevision,period.ready,period.error]);
  const visible=period.ready&&!period.error?data:null;const summary=visible?.summary,records=visible?.records || [],total=visible?.pagination?.total ?? records.length;
  const averages=summary?.dailyAverages;
  const select=(label:string,key:keyof typeof initial,values:[string,string][])=> <label className="ops-filter" key={key}><span>{label}</span><select aria-label={`Attendance ${label.toLowerCase()}`} value={filters[key]} onChange={e=>change(key,e.target.value)}><option value="">All {label.toLowerCase()}</option>{values.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>;
  const reset=()=>{setAdvanced(false);setFilters(initial);setQuery('');setPage(1);};
  const trend=data?.dailyTrend || [],peak=Math.max(1,...trend.map((r:any)=>r.total || 0));
  return <section ref={area} className="commissioner-workspace space-y-5"><div className="commissioner-heading"><div><div className="commissioner-kicker"><Users size={15}/>WORKFORCE OVERSIGHT · {city.name}</div><h1>Attendance</h1><p>Presence, completed punches and employee attendance.</p></div><div className="commissioner-actions no-print"><button disabled={!period.ready||Boolean(period.error)} onClick={()=>printElement(`${city.name} · Attendance`,area.current,`${from} to ${to}`)}><Printer size={15}/>Print / Save PDF</button>{onUpload&&matrixStore.currentUser&&matrixStore.hasCapability(matrixStore.currentUser,'uploadAttendance',city.id)&&<button className="dark" onClick={onUpload}><Upload size={15}/>Upload attendance Excel</button>}<button className="workspace-secondary-button" disabled={!records.length} onClick={()=>downloadCsv('attendance-page.csv',generateCsv(['Employee','Date','Designation','Office','Status','In','Out'],records.map((r:any)=>[r.employeeName,r.attendanceDate,r.designation,r.officeLocation,r.status,r.inTime,r.outTime])))}><Download size={15}/>Export this page</button></div></div>
    <ReceivedDateCalendar source="attendance" cityId={city.id} revision={matrixStore.loadRevision} period={period}/>
    {differentOverviewDates&&<div className="commissioner-actions no-print"><span className="chart-footnote">City Overview uses {receivedDateLabel(overviewRange.from)} – {receivedDateLabel(overviewRange.to)}. Compare attendance using the same dates and zone/ward filters.</span><button onClick={()=>period.setRange(overviewRange.from,overviewRange.to)}>Use City Overview dates</button></div>}
    <section ref={filterPanel} className="ops-filter-panel"><div className="attendance-filters"><label className="ops-filter"><span>Search employee</span><div className="attendance-search"><Search size={14}/><input aria-label="Search attendance employees" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name or attendance ID"/></div></label>{select('Zones','zoneId',[...(focus?[[FOCUS_SCOPE,focusLabel(focus)] as [string,string]]:[]),...zones.filter(z=>z.cityId===city.id).map(z=>[z.id,z.name] as [string,string])])}{select('Wards','wardId',wards.filter(w=>w.cityId===city.id&&matchesZoneChoice(filters.zoneId,focus,w.zoneId,w.id)).map(w=>[w.id,w.name]))}{select('Statuses','status',[['PRESENT','Present'],['ABSENT','Absent']])}<button ref={filterTrigger} className="ops-more" aria-expanded={advanced} onClick={()=>setAdvanced(v=>!v)}><SlidersHorizontal size={14}/>More filters{Object.entries(filters).some(([k,v])=>!['zoneId','wardId','status','search'].includes(k)&&v)?' •':''}</button><button className="ops-reset" onClick={reset}>Reset filters</button></div>{advanced&&<div className="ops-advanced-grid">{select('Designations','designation',(data?.filters?.designations || []).map((v:string)=>[v,v]))}{select('Offices','officeLocation',(data?.filters?.officeLocations || []).map((v:string)=>[v,v]))}{select('Divisions','divisionUnit',(data?.filters?.divisionUnits || []).map((v:string)=>[v,v]))}{select('Punch states','checkoutState',[['CHECKED_OUT','Checked out'],['OPEN_CHECKIN','Open check-in'],['NO_PUNCH','No punch'],['HAS_CHECKIN','Checked in'],['COMPLETED_WORK','Completed work']])}{select('Work durations','workDurationBucket',['< 4h','4-6h','6-8h','8-10h','10h+'].map(v=>[v,v]))}</div>}</section>
    {error&&<div role="alert" className="compact-error">Attendance could not be loaded.<button onClick={()=>setRevision(n=>n+1)}>Retry</button><details><summary>Details</summary>{error}</details></div>}
    {loading&&<p role="status" className="chart-footnote">{summary?'Loading attendance records…':'Loading attendance summary and records…'}</p>}
    <div className="home-kpis attendance-kpis">{[
      {label:'Average daily attendance rate',value:summary?.dailyAttendanceRate==null?'—':`${number(summary.dailyAttendanceRate)}%`,note:`${count(averages?.totalRecords)} records per received day`,icon:CalendarCheck,tone:'green',key:'status',filter:''},
      {label:'Average present / day',value:count(averages?.present),note:`${count(averages?.absent)} absent per day`,icon:Users,tone:'green',key:'status',filter:'PRESENT'},
      {label:'Average checked out / day',value:count(averages?.checkedOut),note:'Recorded checkouts per received day',icon:CheckCheck,tone:'neutral',key:'checkoutState',filter:'CHECKED_OUT'},
      {label:'Average open check-ins / day',value:count(averages?.openCheckIns),note:`${count(averages?.noPunch)} without punches per day`,icon:Clock3,tone:'yellow',key:'checkoutState',filter:'OPEN_CHECKIN'}
    ].map(k=><button key={k.label} data-tone={k.tone} onClick={()=>change(k.key as keyof typeof initial,k.filter)}><span><k.icon size={17}/>{k.label}</span><strong>{k.value}</strong><footer>{k.note}</footer></button>)}</div>
    {summary&&<p className="chart-footnote">Daily averages use {number(summary.recordedDays)} received attendance dates within this range and employee/location filters. Dates without received data are excluded. The rate is the mean of each received date's present percentage before status and punch filters; those filters apply to the record averages. {number(summary.totalRecords)} matching records in total.</p>}
    <AttendanceInsights data={visible} onFilter={(key,value)=>{if(key==='search')setQuery(value);else change(key as keyof typeof initial,value);}} onDay={date=>period.setRange(date,date)}/>
    <section className="workspace-panel"><div className="workspace-panel-heading"><div><span className="workspace-eyebrow">ATTENDANCE REGISTER</span><h2>Employee attendance</h2></div><span className="subtle-chip">{number(total)} records</span></div>{loading&&!period.error&&<p role="status" className="p-5 text-xs text-slate-500">Updating attendance…</p>}<div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr><th>Employee</th><th>Date</th><th>Designation / office</th><th>Zone / ward</th><th>Check-in / out</th><th>Status</th></tr></thead><tbody>{records.map((r:any,i:number)=><tr key={r.id || `${r.attendanceId}-${r.attendanceDate}-${i}`}><td><strong>{r.employeeName}</strong><small className="block text-slate-400">{r.attendanceId}</small></td><td>{String(r.attendanceDate || '').slice(0,10)}</td><td>{r.designation || 'Not recorded'}<small className="block text-slate-400">{r.officeLocation}</small></td><td>{(r.zones || []).map((id:string)=>zones.find(z=>z.id===id)?.name || id).join(', ') || '—'}<small className="block text-slate-400">{(r.wards || []).map((id:string)=>wards.find(w=>w.id===id)?.name || id).join(', ')}</small></td><td>{r.inTime || '—'}<small className="block text-slate-400">{r.outTime || '—'}</small></td><td><StatusBadge status={String(r.status).toLowerCase()}/></td></tr>)}</tbody></table></div>{!loading&&!error&&!period.error&&!records.length&&<div className="home-empty">No attendance records match this selection.</div>}<Pagination page={page} pages={Math.max(1,data?.pagination?.totalPages || 1)} total={total} size={size} onPage={setPage} onSize={s=>{setSize(s);setPage(1);}} noun="attendance records"/></section>
  </section>;
}
