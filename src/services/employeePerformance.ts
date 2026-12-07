export type Allocation = 'under' | 'met' | 'unassigned' | 'missing_length';
export interface EmployeeDay { date:string; state:string; status:string|null; inTime:string|null; outTime:string|null; reason:string }
export interface EmployeeAssignment { id:string; name:string; code:string|null; wardId:string; zoneId:string; ward:string; zone:string; segmentCount:number; meters:number|null }
export interface EmployeePerformanceRow {
  userId:string; name:string; employeeId:string|null; zoneIds:string[]; wardIds:string[];
  beatCount:number; assignments:EmployeeAssignment[]; totalMeters:number|null; measuredMeters:number;
  missingLengths:number; allocation:Allocation; shortfallMeters:number|null;
  presentDays:number; absentDays:number; matchedDays:number; notFoundDays:number; noDataDays:number; reviewDays:number; otherDays:number;
  attendancePercent:number|null; lastPresentDate:string|null; todayState:string; daily:EmployeeDay[];
}
export interface EmployeePerformanceData {
  cityId:string; from:string; to:string; today:string; thresholdMeters:number; days:number; receivedDates:string[];
  geography:{id:string;name:string;displayName:string|null;level:string;parentId:string|null}[];
  employees:EmployeePerformanceRow[];
}
export const ALLOCATION_LABELS:Record<Allocation,string>={under:'Under 700m',met:'700m+',unassigned:'Unassigned',missing_length:'Length missing'};
export const DAY_LABELS:Record<string,string>={present:'Present',absent:'Absent',not_found:'Record not found',no_data:'No sheet data',review:'Needs review',other:'Other status'};
export interface EmployeeFilters { query:string; zone:string; ward:string; allocation:string; attendance:string; sort:string }
export const emptyEmployeeFilters:EmployeeFilters={query:'',zone:'',ward:'',allocation:'',attendance:'',sort:'meters_asc'};
export function selectEmployeeRows(rows:EmployeePerformanceRow[],filter:EmployeeFilters) {
  const query=filter.query.trim().toLocaleLowerCase();
  const value=(r:EmployeePerformanceRow)=>filter.sort.startsWith('attendance')?r.attendancePercent:filter.sort.startsWith('beats')?r.beatCount:r.totalMeters;
  return rows.filter(r=>(!query||`${r.name} ${r.employeeId||''}`.toLocaleLowerCase().includes(query))&&(!filter.zone||r.zoneIds.includes(filter.zone))&&(!filter.ward||r.wardIds.includes(filter.ward))&&(!filter.allocation||r.allocation===filter.allocation)&&(!filter.attendance||(filter.attendance==='today_present'?r.todayState==='present':filter.attendance==='gaps'?r.notFoundDays+r.noDataDays+r.reviewDays+r.otherDays>0:filter.attendance==='present'?r.presentDays>0:filter.attendance==='absent'?r.absentDays>0:r.todayState===filter.attendance))).sort((a,b)=>{
    if(filter.sort==='name')return a.name.localeCompare(b.name,'en',{numeric:true});
    const av=value(a),bv=value(b);
    if(av===null&&bv!==null)return 1;if(bv===null&&av!==null)return -1;
    return (av===null||bv===null?0:(filter.sort.endsWith('desc')?bv-av:av-bv))||a.name.localeCompare(b.name,'en',{numeric:true});
  });
}
export function employeeSummary(rows:EmployeePerformanceRow[]) {
  return {total:rows.length,presentToday:rows.filter(r=>r.todayState==='present').length,under:rows.filter(r=>r.allocation==='under').length,met:rows.filter(r=>r.allocation==='met').length,unassigned:rows.filter(r=>r.allocation==='unassigned').length,missing:rows.filter(r=>r.allocation==='missing_length').length};
}
export function employeeExportRows(rows:EmployeePerformanceRow[]) {
  return rows.map(r=>[r.name,r.employeeId,r.assignments.map(b=>b.zone).filter((n,i,a)=>a.indexOf(n)===i).join('; '),r.assignments.map(b=>b.ward).filter((n,i,a)=>a.indexOf(n)===i).join('; '),r.beatCount,r.totalMeters===null?null:Number(r.totalMeters.toFixed(2)),ALLOCATION_LABELS[r.allocation],r.shortfallMeters===null?null:Number(r.shortfallMeters.toFixed(2)),r.missingLengths,r.presentDays,r.absentDays,r.notFoundDays,r.noDataDays,r.reviewDays,r.otherDays,r.attendancePercent===null?null:Number(r.attendancePercent.toFixed(1)),r.lastPresentDate,DAY_LABELS[r.todayState]||r.todayState]);
}
