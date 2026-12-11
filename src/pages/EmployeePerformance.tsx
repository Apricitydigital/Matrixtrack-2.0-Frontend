import React, { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowRight, CalendarCheck, Check, ChevronRight, MapPin, RefreshCw, Route, Search, ShieldCheck, Users } from 'lucide-react';
import type { City } from '../types';
import { api } from '../services/api';
import { matrixStore } from '../services/store';
import { downloadCsv, generateCsv } from '../services/csv';
import { Drawer } from '../components/common/Drawer';
import { Pagination, usePagination } from '../components/common/Pagination';
import { WardBeatSummary, useWardBeatRegister } from '../components/common/WardBeatSummary';
import { ALLOCATION_LABELS, DAY_LABELS, emptyEmployeeFilters, employeeReportCount, selectEmployeeRows, employeeSummary, employeeExportRows, classifyEmployeeBeats, attachBeatReportsFromVisits, type EmployeeAssignment, type EmployeeBeatReport, type EmployeeFilters, type EmployeePerformanceData, type EmployeePerformanceRow } from '../services/employeePerformance';
import { loadInspectionCoverage } from '../services/inspectionCoverage';
import { inspectionStatusLabel } from '../services/inspectionStatus';
import '../styles/employee-performance.css';

const number=(n:number|null,d=0)=>n===null?'—':n.toLocaleString('en-IN',{maximumFractionDigits:d});
const date=(s:string|null)=>s?new Date(s+'T12:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}):'Not recorded';
const time=(s:string|null)=>s?new Date(s).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'}):'—';
const meters=(n:number|null)=>n===null?'Length missing':`${number(n,2)} m`;
function AllocationBadge({row}:{row:EmployeePerformanceRow}) {return <span className={`ep-badge ep-${row.allocation}`}>{row.allocation==='met'&&<Check size={12}/>}<span>{ALLOCATION_LABELS[row.allocation]}</span></span>;}

function EmployeeDetailLoader({row,data,onSelectReport,onSelectBeat}:{row:EmployeePerformanceRow;data:EmployeePerformanceData;onSelectReport:(id:string)=>void;onSelectBeat?:(beat:{id:string;zoneId?:string;wardId?:string})=>void}) {
  const [revision,setRevision]=useState(0);
  const key=JSON.stringify([data.cityId,data.from,data.to,row.userId,revision]);
  const [read,setRead]=useState<{key:string;row?:EmployeePerformanceRow;error?:string;reportsLoading?:boolean;reportsError?:string}>({key:''});
  useEffect(()=>{
    const controller=new AbortController();
    let activeRow:EmployeePerformanceRow|undefined=row.daily.length===data.days?row:undefined;
    setRead({key,row:activeRow,reportsLoading:activeRow?activeRow.assignments.some(b=>b.reports===undefined):false});
    const load=async()=>{
      if(!activeRow){
        const response:EmployeePerformanceData=await api(`/city/attendance/employee-performance?${new URLSearchParams({cityId:data.cityId,from:data.from,to:data.to,employeeUserId:row.userId})}`,{signal:controller.signal,cache:'no-store'});
        const employee=response.employees.find(e=>e.userId===row.userId);
        if(response.cityId!==data.cityId||response.from!==data.from||response.to!==data.to||!employee||employee.daily.length!==data.days)throw new Error('Employee details do not match this selection.');
        activeRow=classifyEmployeeBeats(employee,response.thresholdMeters);
      }
      if(!activeRow.assignments.some(b=>b.reports===undefined)){
        if(!controller.signal.aborted)setRead({key,row:activeRow,reportsLoading:false});
        return;
      }
      if(!controller.signal.aborted)setRead({key,row:activeRow,reportsLoading:true});
      try{
        const coverage=await loadInspectionCoverage({id:data.cityId,enabledModules:['sweeping']},data.from,data.to,controller.signal,false);
        if(controller.signal.aborted)return;
        if(coverage.failedModules.includes('sweeping')){
          setRead({key,row:activeRow,reportsLoading:false,reportsError:coverage.errors[0]||'Unable to load Daroga sweeping reports.'});
          return;
        }
        const beatEmployeeCounts=Object.fromEntries(coverage.assets.map(asset=>[asset.id,asset.employees.length]));
        setRead({key,row:attachBeatReportsFromVisits(activeRow,coverage.visits,beatEmployeeCounts),reportsLoading:false});
      }catch(e){
        if(!controller.signal.aborted)setRead({key,row:activeRow,reportsLoading:false,reportsError:e instanceof Error?e.message:'Unable to load Daroga sweeping reports.'});
      }
    };
    load().catch(e=>{if(!controller.signal.aborted)setRead({key,error:e instanceof Error?e.message:'Unable to load attendance details.'});});
    return()=>controller.abort();
  },[key]);
  const employee=read.key===key?read.row:row.daily.length===data.days?row:undefined;
  const error=read.key===key?read.error:undefined;
  const reportsLoading=read.key===key?Boolean(read.reportsLoading):false;
  const reportsError=read.key===key?read.reportsError:undefined;
  if(error)return <div className="ep-error" role="alert"><strong>Attendance details unavailable</strong><p>{error}</p><button onClick={()=>setRevision(n=>n+1)}>Try again</button></div>;
  if(!employee)return <div className="ep-loading" role="status"><RefreshCw className="ep-spin"/><strong>Loading employee details</strong></div>;
  return <EmployeeDetails row={employee} data={data} onSelectReport={onSelectReport} onSelectBeat={onSelectBeat} reportsLoading={reportsLoading} reportsError={reportsError}/>;
}

function EmployeeDetails({row,data,onSelectReport,onSelectBeat,reportsLoading,reportsError}:{row:EmployeePerformanceRow;data:EmployeePerformanceData;onSelectReport:(id:string)=>void;onSelectBeat?:(beat:{id:string;zoneId?:string;wardId?:string})=>void;reportsLoading?:boolean;reportsError?:string}) {
  const [selectedDay,setSelectedDay]=useState('');
  const [openingReportId,setOpeningReportId]=useState('');
  const [reportOpenError,setReportOpenError]=useState('');
  const day=row.daily.find(d=>d.date===selectedDay);
  const paging=usePagination([...row.daily].reverse(),row.userId+data.from+data.to,10);
  const openReport=async(beat:EmployeeAssignment,report:EmployeeBeatReport)=>{
    if(openingReportId)return;
    setOpeningReportId(report.id);
    setReportOpenError('');
    try{
      const id=await matrixStore.loadOperationalReport('sweeping',report.id,{name:beat.name,zoneId:beat.zoneId,wardId:beat.wardId},report.raw);
      onSelectReport(id);
    }catch(e){
      setReportOpenError(e instanceof Error?e.message:'Unable to open this report.');
    }finally{
      setOpeningReportId('');
    }
  };
  return <div className="ep-details">
    <div className="ep-detail-title"><div className={`ep-avatar ep-${row.allocation}`}>{row.name.slice(0,1)}</div><div><span>EMPLOYEE · {row.employeeId||'ID not recorded'}</span><h3 className={`ep-name ep-${row.allocation}`}>{row.name}</h3><AllocationBadge row={row}/></div></div>
    <div className="ep-detail-stats"><article><span>Assigned beats</span><strong>{row.beatCount}</strong></article><article><span>Total assigned</span><strong>{row.totalMeters===null?'—':meters(row.totalMeters)}</strong></article><article><span>Present days</span><strong>{row.presentDays} <small>/ {data.days}</small></strong></article></div>
    {row.shortfallMeters!==null&&<p className="ep-callout ep-under">{meters(row.shortfallMeters)} combined shortfall across beats below {data.thresholdMeters} m.</p>}
    {!!row.missingLengths&&<p className="ep-callout">{row.missingLengths} assigned beat(s) have incomplete route length. Known length: {meters(row.measuredMeters)}. These beats cannot be classified until their lengths are available.</p>}
    <section><div className="ep-section-title"><div><span>CURRENT ALLOCATION</span><h3>Assigned beats & route length</h3></div><Route size={19}/></div><p className="ep-caption">Only this employee’s assigned route segments are counted. Assignments show the current register.</p>
      <div className="ep-beat-list">{row.assignments.map(b=>{const under=b.meters!==null&&b.meters<data.thresholdMeters,cls=under?'ep-beat-under':'',inner=<><span className="ep-route-icon"><Route size={18}/></span><div><strong>{b.name}</strong><small>{b.code||'No beat code'} · {b.zone} · {b.ward}</small><small>{b.segmentCount?`${b.segmentCount} assigned segment(s)`:'Beat-level assignment'}</small></div><b>{meters(b.meters)}<small>{b.meters===null?'Benchmark unavailable':under?`Below ${data.thresholdMeters} m`:`${data.thresholdMeters} m or more`}</small></b>{onSelectBeat&&<ChevronRight size={16}/>}</>;return onSelectBeat?<button type="button" key={b.id} className={cls} aria-label={`Open ${b.name} in ${b.ward}`} onClick={()=>onSelectBeat({id:b.id,zoneId:b.zoneId,wardId:b.wardId})}>{inner}</button>:<article key={b.id} className={cls}>{inner}</article>;})}{!row.assignments.length&&<p className="ep-empty-small">No approved beat is currently assigned to this employee.</p>}</div>
    </section>
    <section><div className="ep-section-title"><div><span>SELECTED DATE RANGE</span><h3>Sweeping reports by beat</h3></div></div><p className="ep-caption">Reports are submitted by the Daroga and linked through currently assigned segments. Assignments may have changed since a report was submitted; a report does not prove who completed the work.</p>{reportOpenError&&<p className="ep-callout ep-under" role="alert">{reportOpenError}</p>}{row.assignments.map(beat=><div key={beat.id} className="ep-report-group"><strong>{beat.name}</strong>{beat.reports===undefined?<p>{reportsLoading?'Loading Daroga sweeping reports…':reportsError||'Unable to load Daroga sweeping reports.'}</p>:beat.reports.length?beat.reports.map(report=><button key={report.id} className="ep-report-link" disabled={Boolean(openingReportId)} onClick={()=>void openReport(beat,report)}><span>{new Date(report.createdAt).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'})} IST · {inspectionStatusLabel(report.status)}{report.submittedByName?` · Daroga: ${report.submittedByName}`:''}</span><span>{openingReportId===report.id?'Opening…':'View report →'}</span></button>):<p>No report submitted by Daroga for this beat in the selected dates.</p>}</div>)}{!row.assignments.length&&<p className="ep-empty-small">No report submitted by Daroga — no approved beat is currently assigned to this employee.</p>}</section>
    <section><div className="ep-section-title"><div><span>{date(data.from)} — {date(data.to)}</span><h3>Attendance calendar</h3></div><CalendarCheck size={19}/></div>
      <div className="ep-calendar-key">{Object.entries(DAY_LABELS).map(([state,label])=><span key={state}><i className={`ep-day-${state}`}/>{label}</span>)}</div>
      <div className="ep-calendar">{row.daily.map(d=><button key={d.date} className={`ep-day-${d.state}`} aria-pressed={selectedDay===d.date} aria-label={`${date(d.date)}: ${DAY_LABELS[d.state]}`} title={`${date(d.date)} · ${DAY_LABELS[d.state]}`} onClick={()=>setSelectedDay(d.date)}><small>{new Date(d.date+'T12:00:00Z').toLocaleDateString('en-IN',{month:'short',timeZone:'Asia/Kolkata'})}</small><strong>{Number(d.date.slice(-2))}</strong></button>)}</div>
      {day&&<div className="ep-day-detail" role="status"><strong>{date(day.date)} · {DAY_LABELS[day.state]}</strong><p>In: {time(day.inTime)} · Out: {time(day.outTime)} (IST)</p><small>{day.state==='other'?`Sheet status: ${day.status}. `:''}{day.reason}</small></div>}
      <div className="ep-detail-stats"><article><span>Confirmed present</span><strong>{row.presentDays}</strong></article><article><span>Confirmed absent</span><strong>{row.absentDays}</strong></article><article><span>Unresolved / no data</span><strong>{row.notFoundDays+row.noDataDays+row.reviewDays+row.otherDays}</strong></article></div>
      <p className="ep-caption">Attendance rate = present ÷ (confirmed present + confirmed absent). Missing sheets, unmatched records, conflicts and other statuses are excluded. No duty or holiday schedule is inferred.</p>
    </section>
    <section><div className="ep-section-title"><h3>Daily punch details</h3><span>All times in IST</span></div><div className="ep-scroll"><table className="ep-table"><thead><tr><th>Date</th><th>Status</th><th>In</th><th>Out</th></tr></thead><tbody>{paging.rows.map(d=><tr key={d.date}><td>{date(d.date)}</td><td><span className={`ep-badge ep-day-${d.state}`}>{DAY_LABELS[d.state]}</span>{d.state==='other'&&<small>{d.status}</small>}</td><td>{time(d.inTime)}</td><td>{time(d.outTime)}</td></tr>)}</tbody></table></div><Pagination {...paging} noun="days"/></section>
  </div>;
}

const wardRegisterFilters={...emptyEmployeeFilters,sort:'name'};

export function EmployeePerformance({city,onSelectReport,onSelectBeat,showWardBeats=false}:{city:City;onSelectReport:(id:string)=>void;onSelectBeat?:(beat:{id:string;zoneId?:string;wardId?:string})=>void;showWardBeats?:boolean}) {
  const {from,to}=matrixStore.getDateRange();
  const initialFilters=showWardBeats?wardRegisterFilters:emptyEmployeeFilters;
  const [revision,setRevision]=useState(0),[filter,setFilter]=useState<EmployeeFilters>(initialFilters),[selected,setSelected]=useState<string|null>(null);
  const {scope:beatScope,failed:beatScopeFailed}=useWardBeatRegister(showWardBeats?city.id:undefined,revision,filter.zone,filter.ward);
  const key=JSON.stringify([city.id,from,to,matrixStore.loadRevision,revision]);
  const [read,setRead]=useState<{key:string;data?:EmployeePerformanceData;error?:string;reportsLoading?:boolean;totalSweepingReports?:number}>({key:''});
  const data=read.key===key?read.data:undefined,error=read.key===key?read.error:undefined,loading=!data&&!error,reportsLoading=read.key===key?Boolean(read.reportsLoading):false;
  useEffect(()=>{
    const controller=new AbortController();setRead({key,reportsLoading:true});setSelected(null);
    api(`/city/attendance/employee-performance?${new URLSearchParams({cityId:city.id,from,to})}`,{signal:controller.signal,cache:'no-store'}).then((response:EmployeePerformanceData)=>{
      if(response.cityId!==city.id||response.from!==from||response.to!==to)throw new Error('Employee data does not match the selected city and dates.');
      const classified={...response,employees:response.employees.map(row=>classifyEmployeeBeats(row,response.thresholdMeters))};
      if(controller.signal.aborted)return;
      setRead({key,data:classified,reportsLoading:true});
      loadInspectionCoverage({id:city.id,enabledModules:['sweeping']},from,to,controller.signal,false).then(coverage=>{
        if(controller.signal.aborted)return;
        if(coverage.failedModules.includes('sweeping')){
          setRead(prev=>prev.key===key?{...prev,reportsLoading:false}:prev);
          return;
        }
        const beatEmployeeCounts=Object.fromEntries(coverage.assets.map(asset=>[asset.id,asset.employees.length]));
        setRead(prev=>prev.key===key&&prev.data?{...prev,data:{...prev.data,employees:prev.data.employees.map(row=>attachBeatReportsFromVisits(row,coverage.visits,beatEmployeeCounts))},reportsLoading:false,totalSweepingReports:coverage.visits.length}:prev);
      }).catch(()=>{if(!controller.signal.aborted)setRead(prev=>prev.key===key?{...prev,reportsLoading:false}:prev);});
    }).catch(e=>{if(!controller.signal.aborted)setRead({key,error:e instanceof Error?e.message:'Unable to load employee performance.',reportsLoading:false});});
    return ()=>controller.abort();
  },[key]);
  useEffect(()=>{setFilter(initialFilters);},[city.id,initialFilters]);
  const update=(field:keyof EmployeeFilters,value:string)=>setFilter(f=>({...f,[field]:value,...(field==='zone'?{ward:''}:{})}));
  const geo=data?.geography||[],name=(id:string)=>{const g=geo.find(g=>g.id===id);return g?.name||'Not recorded';};
  const beatArea=filter.ward?name(filter.ward):filter.zone?name(filter.zone):city.name;
  const geographyNames=(ids:string[])=>ids.map(name).join(', ')||'Not recorded';
  const receivedCount=data?.receivedDates.length||0,isRange=(data?.days||1)>1;
  const employees=data?.employees||[];
  const scopedEmployees=beatScope?employees.filter(row=>beatScope.counts.has(row.userId)
    || ((!filter.zone||row.zoneIds.includes(filter.zone))&&(!filter.ward||row.wardIds.includes(filter.ward))))
    .map(row=>({...row,beatCount:beatScope.counts.get(row.userId)??0})):employees;
  const rowFilter=beatScope?{...filter,zone:'',ward:''}:filter;
  const base=selectEmployeeRows(scopedEmployees,{...rowFilter,allocation:'',attendance:'',reports:''}),summary=employeeSummary(base,receivedCount);
  const rows=selectEmployeeRows(scopedEmployees,rowFilter),paging=usePagination(rows,key+JSON.stringify(filter),showWardBeats?10:20);
  const beatCount=(row:EmployeePerformanceRow)=>showWardBeats&&!beatScope?null:row.beatCount;
  const selectedRow=data?.employees.find(r=>r.userId===selected);
  const presentCard=!data
    ? {label:'Present today',value:0,note:'Attendance today',choice:'today'}
    : isRange
      ? {label:'Avg present / day',value:summary.avgPresentPerDay,note:receivedCount===0?'No sheet received in range':`${summary.avgAttendanceRate!==null?`${summary.avgAttendanceRate}% rate · `:''}${receivedCount} sheet day${receivedCount===1?'':'s'}`,choice:'present_range'}
      : {label:data.from===data.today?'Present today':'Present on day',value:data.from===data.today?summary.presentToday:summary.avgPresentPerDay,note:receivedCount===0?(data.from===data.today?'Sheet not received today':'Sheet not received'):`${summary.avgAttendanceRate!==null?`${summary.avgAttendanceRate}% rate · `:''}${date(data.receivedDates[0])}`,choice:'today'};
  const cards=[{label:'Registered employees',value:summary.total,note:'Current employee accounts',icon:Users,choice:'',tone:'total'}, {...presentCard,icon:CalendarCheck,tone:'present'}, {label:'Under 700m',value:summary.under,note:'At least one beat below 700 m',icon:Route,choice:'under',tone:'under'}, {label:'700m & above',value:summary.met,note:'All assigned beats at least 700 m',icon:ShieldCheck,choice:'met',tone:'met'}, {label:'Unassigned',value:summary.unassigned,note:'No approved beats assigned',icon:MapPin,choice:'unassigned',tone:'unassigned'}];
  const active=(choice:string)=>choice==='today'?filter.attendance==='today_present':choice==='present_range'?filter.attendance==='present':filter.allocation===choice&&filter.attendance!=='today_present'&&filter.attendance!=='present';
  const extraFilters=<> <label><span>Allocation</span><select value={filter.allocation} onChange={e=>update('allocation',e.target.value)}><option value="">All allocations</option>{Object.entries(ALLOCATION_LABELS).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label><label><span>Attendance</span><select value={filter.attendance} onChange={e=>update('attendance',e.target.value)}><option value="">All attendance</option><option value="today_present">Present today</option><option value="present">Present in range</option><option value="absent">Absent in range</option><option value="gaps">Missing / needs review</option></select></label><label><span>Daroga reports</span><select value={filter.reports} onChange={e=>update('reports',e.target.value)}><option value="">All reports</option><option value="submitted">Report submitted</option><option value="none">No report submitted</option></select></label><label><span>Sort by</span><select value={filter.sort} onChange={e=>update('sort',e.target.value)}><option value="meters_asc">Meters: low to high</option><option value="meters_desc">Meters: high to low</option><option value="reports_desc">Most reports first</option><option value="beats_desc">Most beats first</option><option value="attendance_desc">Attendance: high to low</option><option value="attendance_asc">Attendance: low to high</option><option value="name">Employee name</option></select></label></>;
  const overview=<section className="ep-summary" aria-label="Employee overview">{cards.map(c=><button key={c.label} disabled={!data} className={`ep-stat ep-stat-${c.tone}`} aria-pressed={active(c.choice)} onClick={()=>setFilter(f=>({...f,allocation:c.choice==='today'||c.choice==='present_range'?'':c.choice,attendance:c.choice==='today'?'today_present':c.choice==='present_range'?'present':''}))}><div><span>{c.label}</span><c.icon size={17}/></div><strong>{data?number(c.value):'—'}</strong><small>{c.note}</small></button>)}</section>;
  const exportRows=()=>downloadCsv(`Employee-performance-${city.name}-${from}-${to}.csv`,generateCsv(['Employee','Employee ID','Assigned zones','Assigned wards',showWardBeats?'Beat count in '+beatArea:'Beat count','Total assigned meters','Allocation status','Combined beat shortfall meters','Beats with missing length','Present days','Absent days','Record not found days','No sheet days','Review days','Other status days','Attendance % (confirmed days)','Last present in range','Today status','From','To','Allocation basis','Attendance basis'],employeeExportRows(rows).map((r,index)=>[...r.slice(0,4),beatCount(rows[index]),...r.slice(5),from,to,'Current approved route assignments; 700m per employee per beat','Identifier matched; missing data excluded from rate'])));
  return <div className={showWardBeats?"ep-page ep-ward-register":"ep-page"}>
    <header className="ep-hero"><div><span className="ep-eyebrow"><Users size={14}/> WORKFORCE OVERSIGHT</span><h1>Employee performance<span>.</span></h1><p>Every employee. Every assigned meter. A clear view of attendance.</p><div className="ep-hero-meta"><span><MapPin size={13}/>{city.name}</span><span><CalendarCheck size={13}/>{date(from)}{from!==to?` — ${date(to)}`:''}</span></div></div><div className="ep-hero-actions"><button onClick={()=>setRevision(n=>n+1)} disabled={loading} aria-label="Refresh employee performance"><RefreshCw size={15} className={loading?'ep-spin':''}/>Refresh</button><button className="ep-export" disabled={!data||!rows.length} onClick={exportRows}><ArrowDownToLine size={15}/>Export view</button></div><Route className="ep-hero-watermark" aria-hidden="true"/></header>
    {error&&<div className="ep-error" role="alert"><strong>Employee performance unavailable</strong><p>{error}</p><button onClick={()=>setRevision(n=>n+1)}>Try again <ArrowRight size={14}/></button></div>}
    {showWardBeats?<details className="ep-employee-overview"><summary>Employee overview</summary>{overview}</details>:overview}
    <section className="ep-register">
      <div className="ep-register-heading"><div><span className="ep-eyebrow">ALLOCATION & ATTENDANCE</span><h2>The employee register</h2><p>Each assigned beat is checked against the {data?.thresholdMeters??700}m benchmark per employee.</p></div><span className="ep-count">{data?rows.length:'—'} employees</span></div>
      <div className="ep-filters"><label className="ep-search"><span>Find employee</span><div><Search size={16}/><input placeholder="Search name or employee ID" value={filter.query} onChange={e=>update('query',e.target.value)}/></div></label><label><span>Zone</span><select value={filter.zone} onChange={e=>update('zone',e.target.value)}><option value="">All zones</option>{geo.filter(g=>g.level==='ZONE').sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true})).map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label><label><span>Ward</span><select value={filter.ward} onChange={e=>update('ward',e.target.value)}><option value="">All wards</option>{geo.filter(g=>g.level==='WARD'&&(!filter.zone||g.parentId===filter.zone)).sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true})).map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>{!showWardBeats&&extraFilters}</div>
      {showWardBeats&&<>
        <WardBeatSummary scope={beatScope} failed={beatScopeFailed} area={beatArea}/>
        <details className="ep-extra-filters"><summary>More filters and sorting</summary><div className="ep-filters">{extraFilters}</div></details>
      </>}
      <div className="ep-register-meta"><span>{data?`${data.receivedDates.length} of ${data.days} dates have attendance sheets`:'Loading current assignments and attendance…'}{data&&!reportsLoading&&typeof read.totalSweepingReports==='number'&&` · ${summary.withReports} of ${base.length} employees have Daroga reports (${read.totalSweepingReports} sweeping reports in city)`} · Select an employee for details</span><div className="flex items-center gap-4">{data&&!reportsLoading&&summary.withReports>0&&filter.reports!=='submitted'&&<button onClick={()=>update('reports','submitted')}>Show {summary.withReports} with reports</button>}<button onClick={()=>setFilter(initialFilters)}>Reset filters</button></div></div>
      {!!summary.missing&&<button className="ep-length-notice" onClick={()=>update('allocation','missing_length')}><span><strong>{summary.missing} employees</strong> have assigned beats with missing length. Review these before comparing allocation.</span><ChevronRight size={16}/></button>}
      <div className="ep-scroll"><table className="ep-table ep-main-table"><thead><tr><th>Employee</th>{!showWardBeats&&<th>Zone / ward</th>}<th>Assigned beats</th><th>Daroga reports</th><th>Total length</th><th>Allocation</th><th>Attendance</th>{!showWardBeats&&<th>Last present</th>}<th><span className="sr-only">Details</span></th></tr></thead><tbody>{data&&paging.rows.map(r=>{const threshold=data.thresholdMeters||700;const belowCount=r.assignments.filter(b=>b.meters!==null&&b.meters<threshold).length;const repCount=employeeReportCount(r);const reportsKnown=r.assignments.some(b=>b.reports!==undefined);const reportedBeats=r.assignments.filter(b=>(b.reports?.length||0)>0).map(b=>b.name);return <tr key={r.userId} className={r.allocation==='under'?'ep-row-under':''}><td><button className="ep-person" onClick={()=>setSelected(r.userId)}><span className={`ep-avatar ep-${r.allocation}`}>{r.name.slice(0,1)}</span><span><strong className={`ep-name ep-${r.allocation}`}>{r.name}</strong><small>{r.employeeId||'ID not recorded'}</small>{showWardBeats&&!filter.ward&&<small>{geographyNames(r.wardIds)}</small>}</span></button></td>{!showWardBeats&&<td className="ep-location"><strong title={geographyNames(r.zoneIds)}>{geographyNames(r.zoneIds)}</strong><small title={geographyNames(r.wardIds)}>{geographyNames(r.wardIds)}</small></td>}<td><strong className="ep-number">{number(beatCount(r))}</strong>{!showWardBeats&&<small>{r.assignments.reduce((n,b)=>n+b.segmentCount,0)} segments</small>}</td><td>{!r.assignments.length?<span className="ep-badge">{showWardBeats ? "No report" : "Unassigned"}</span>:!reportsKnown?<small>{reportsLoading?'Loading…':'—'}</small>:repCount>0?<button type="button" className="ep-badge ep-met" onClick={()=>setSelected(r.userId)}>{repCount} report{repCount===1?'':'s'}</button>:<span className="ep-badge">No report</span>}{reportsKnown&&repCount>0&&<small title={reportedBeats.join(', ')}>{reportedBeats.join(', ')}</small>}</td><td><strong className={`ep-number${r.allocation==='under'?' ep-under':''}`}>{r.totalMeters===null?'—':number(r.totalMeters,2)}{r.totalMeters!==null&&<small className="ep-unit"> m</small>}</strong>{belowCount>0&&<small className="ep-shortfall">{belowCount} beat{belowCount===1?'':'s'} below {threshold} m</small>}{r.missingLengths>0&&<small>{r.missingLengths} length missing</small>}</td><td><AllocationBadge row={r}/>{r.shortfallMeters!==null&&<small className="ep-shortfall">{meters(r.shortfallMeters)} combined shortfall</small>}</td><td className="ep-attendance-cell"><strong>{r.attendancePercent===null?'Not available':`${number(r.attendancePercent,1)}%`}</strong><span className="ep-attendance-track" aria-hidden="true"><i style={{width:`${r.attendancePercent||0}%`}}/></span><small><b>{r.presentDays} P</b> · {r.absentDays} A · {r.notFoundDays+r.noDataDays+r.reviewDays+r.otherDays} unresolved</small></td>{!showWardBeats&&<td><strong>{r.lastPresentDate?date(r.lastPresentDate):'Not recorded'}</strong><small>Within selected dates</small></td>}<td><button className="ep-open" onClick={()=>setSelected(r.userId)} aria-label={`View ${r.name}`}><ChevronRight size={17}/></button></td></tr>;})}</tbody></table></div>
      {data&&<div className="ep-mobile-register">{paging.rows.map(r=>{const repCount=employeeReportCount(r);const reportsKnown=r.assignments.some(b=>b.reports!==undefined);return <button key={r.userId} onClick={()=>setSelected(r.userId)} className={`ep-mobile-card${r.allocation==='under'?' ep-row-under':''}`}><span className="ep-mobile-identity"><span className={`ep-avatar ep-${r.allocation}`}>{r.name.slice(0,1)}</span><span><strong className={`ep-name ep-${r.allocation}`}>{r.name}</strong><small>{r.employeeId||'ID not recorded'}</small></span><ChevronRight size={17}/></span><span className="ep-mobile-location">{geographyNames(r.zoneIds)} · {geographyNames(r.wardIds)}</span><span className="ep-mobile-metrics"><span><small>Assigned beats</small><strong>{number(beatCount(r))}</strong></span><span><small>Total assigned</small><strong>{r.totalMeters===null?'—':meters(r.totalMeters)}</strong></span><span><small>Attendance</small><strong>{r.attendancePercent===null?'—':`${number(r.attendancePercent,1)}%`}</strong></span></span><span className="ep-mobile-bottom"><AllocationBadge row={r}/><span>{reportsKnown&&repCount>0?`${repCount} Daroga report${repCount===1?'':'s'}`:r.shortfallMeters!==null?`${meters(r.shortfallMeters)} shortfall`:`${r.presentDays} present · ${r.absentDays} absent`}</span></span></button>;})}</div>}
      {loading&&<div className="ep-loading" role="status"><RefreshCw size={22} className="ep-spin"/><strong>Bringing your workforce into view</strong><p>Loading employee assignments and attendance.</p></div>}
      {data&&!rows.length&&<div className="ep-empty"><Users size={30}/><h3>No employees found</h3><p>{data.employees.length?'Try another search or clear the filters.':'No non-deleted employee accounts are registered in this city.'}</p></div>}
      {data&&<Pagination {...paging} noun="employees"/>}
    </section>
    <footer className="ep-basis"><ShieldCheck size={17}/><p><strong>Know what you’re comparing.</strong> Allocation uses current approved beats, even when reviewing earlier attendance dates. {showWardBeats?'Beat counts follow the selected area. Length, allocation and report metrics cover each employee?s full assignments.':'Geography filters select employees by registration or assigned beats; their full assigned length is shown.'} Attendance % uses confirmed present and absent records only. Missing data is never counted as absence.</p></footer>
    <Drawer isOpen={Boolean(selectedRow)} onClose={()=>setSelected(null)} title="Employee performance" subtitle={`${city.name} · Allocation & attendance`} width="3xl">{selectedRow&&data&&<EmployeeDetailLoader key={selectedRow.userId+key} row={selectedRow} data={data} onSelectReport={onSelectReport} onSelectBeat={onSelectBeat?(beat)=>{setSelected(null);onSelectBeat(beat);}:undefined}/>}</Drawer>
  </div>;
}
