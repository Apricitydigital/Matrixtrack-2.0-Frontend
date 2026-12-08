export type Allocation = 'under' | 'met' | 'unassigned' | 'missing_length';
export interface EmployeeDay { date:string; state:string; status:string|null; inTime:string|null; outTime:string|null; reason:string }
export interface EmployeeBeatReport {
  id:string;
  status:string;
  createdAt:string;
  submittedByName?:string|null;
  raw?:any;
}
export interface EmployeeAssignment { id:string; name:string; code:string|null; wardId:string; zoneId:string; ward:string; zone:string; segmentCount:number; meters:number|null; reports?:EmployeeBeatReport[] }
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
export interface EmployeeFilters { query:string; zone:string; ward:string; allocation:string; attendance:string; reports:string; sort:string }
export const emptyEmployeeFilters:EmployeeFilters={query:'',zone:'',ward:'',allocation:'',attendance:'',reports:'',sort:'meters_asc'};
export function employeeReportCount(row:EmployeePerformanceRow):number {
  return row.assignments.reduce((sum,b)=>sum+(b.reports?.length||0),0);
}
export function selectEmployeeRows(rows:EmployeePerformanceRow[],filter:EmployeeFilters) {
  const query=filter.query.trim().toLocaleLowerCase();
  const value=(r:EmployeePerformanceRow)=>filter.sort.startsWith('reports')?employeeReportCount(r):filter.sort.startsWith('attendance')?r.attendancePercent:filter.sort.startsWith('beats')?r.beatCount:r.totalMeters;
  return rows.filter(r=>{
    const count=employeeReportCount(r);
    const matchesReports=!filter.reports||(filter.reports==='submitted'?count>0:count===0);
    return (!query||`${r.name} ${r.employeeId||''}`.toLocaleLowerCase().includes(query))&&(!filter.zone||r.zoneIds.includes(filter.zone))&&(!filter.ward||r.wardIds.includes(filter.ward))&&(!filter.allocation||r.allocation===filter.allocation)&&(!filter.attendance||(filter.attendance==='today_present'?r.todayState==='present':filter.attendance==='gaps'?r.notFoundDays+r.noDataDays+r.reviewDays+r.otherDays>0:filter.attendance==='present'?r.presentDays>0:filter.attendance==='absent'?r.absentDays>0:r.todayState===filter.attendance))&&matchesReports;
  }).sort((a,b)=>{
    if(filter.sort==='name')return a.name.localeCompare(b.name,'en',{numeric:true});
    const av=value(a),bv=value(b);
    if(av===null&&bv!==null)return 1;if(bv===null&&av!==null)return -1;
    return (av===null||bv===null?0:(filter.sort.endsWith('desc')?bv-av:av-bv))||a.name.localeCompare(b.name,'en',{numeric:true});
  });
}
export function employeeSummary(rows:EmployeePerformanceRow[], receivedDatesCount=0) {
  const presentTotal=rows.reduce((sum,r)=>sum+r.presentDays,0);
  const matchedTotal=rows.reduce((sum,r)=>sum+r.matchedDays,0);
  const avgPresentPerDay=receivedDatesCount>0?Math.round(presentTotal/receivedDatesCount):0;
  const avgAttendanceRate=matchedTotal>0?Number(((presentTotal/matchedTotal)*100).toFixed(1)):null;
  return {total:rows.length,presentToday:rows.filter(r=>r.todayState==='present').length,avgPresentPerDay,avgAttendanceRate,presentEmployees:rows.filter(r=>r.presentDays>0).length,under:rows.filter(r=>r.allocation==='under').length,met:rows.filter(r=>r.allocation==='met').length,unassigned:rows.filter(r=>r.allocation==='unassigned').length,missing:rows.filter(r=>r.allocation==='missing_length').length,withReports:rows.filter(r=>employeeReportCount(r)>0).length};
}
export function employeeExportRows(rows:EmployeePerformanceRow[]) {
  return rows.map(r=>[r.name,r.employeeId,r.assignments.map(b=>b.zone).filter((n,i,a)=>a.indexOf(n)===i).join('; '),r.assignments.map(b=>b.ward).filter((n,i,a)=>a.indexOf(n)===i).join('; '),r.beatCount,r.totalMeters===null?null:Number(r.totalMeters.toFixed(2)),ALLOCATION_LABELS[r.allocation],r.shortfallMeters===null?null:Number(r.shortfallMeters.toFixed(2)),r.missingLengths,r.presentDays,r.absentDays,r.notFoundDays,r.noDataDays,r.reviewDays,r.otherDays,r.attendancePercent===null?null:Number(r.attendancePercent.toFixed(1)),r.lastPresentDate,DAY_LABELS[r.todayState]||r.todayState]);
}

/** Compare each employee's assigned portion of each beat before display rounding. */
export function classifyEmployeeBeats(row:EmployeePerformanceRow, threshold=700):EmployeePerformanceRow {
  const below=row.assignments.filter(b=>b.meters!==null && b.meters<threshold);
  const missing=row.assignments.filter(b=>b.meters===null).length;
  return {...row, missingLengths:missing, allocation:!row.assignments.length?'unassigned':below.length?'under':missing?'missing_length':'met', shortfallMeters:below.length?below.reduce((sum,b)=>sum+threshold-b.meters!,0):null};
}

export interface SweepingBenchmarkEntry {
  employee: EmployeePerformanceRow;
  beat: EmployeeAssignment;
  shortfallMeters: number;
}

export interface SweepingBenchmarkSummary {
  thresholdMeters: number;
  totalAssignments: number;
  employeesInScope: number;
  employeesBelow: number;
  employeesMet: number;
  employeesMissing: number;
  missingLengthBeats: number;
  belowBeats: SweepingBenchmarkEntry[];
}

export function selectSweepingBenchmark(
  employees: EmployeePerformanceRow[],
  { zoneIds = [], wardIds = [], threshold = 700 }: { zoneIds?: string[]; wardIds?: string[]; threshold?: number } = {},
): SweepingBenchmarkSummary {
  const belowBeats: SweepingBenchmarkEntry[] = [];
  let totalAssignments = 0;
  let employeesInScope = 0;
  let employeesBelow = 0;
  let employeesMet = 0;
  let employeesMissing = 0;
  let missingLengthBeats = 0;

  for (const employee of employees) {
    const scoped = employee.assignments.filter(
      (beat) => (!zoneIds.length || zoneIds.includes(beat.zoneId)) && (!wardIds.length || wardIds.includes(beat.wardId)),
    );
    if (!scoped.length) continue;
    employeesInScope += 1;
    totalAssignments += scoped.length;
    const below = scoped.filter((beat) => beat.meters !== null && beat.meters < threshold);
    const missing = scoped.filter((beat) => beat.meters === null).length;
    missingLengthBeats += missing;
    if (below.length) employeesBelow += 1;
    else if (missing) employeesMissing += 1;
    else employeesMet += 1;
    for (const beat of below) {
      belowBeats.push({ employee, beat, shortfallMeters: threshold - beat.meters! });
    }
  }

  belowBeats.sort(
    (a, b) =>
      b.shortfallMeters - a.shortfallMeters ||
      a.employee.name.localeCompare(b.employee.name, 'en', { numeric: true }) ||
      a.beat.name.localeCompare(b.beat.name, 'en', { numeric: true }),
  );

  return {
    thresholdMeters: threshold,
    totalAssignments,
    employeesInScope,
    employeesBelow,
    employeesMet,
    employeesMissing,
    missingLengthBeats,
    belowBeats,
  };
}

export interface SweepingVisitSummary {
  module?: string;
  assetId?: string;
  status?: string;
  submittedAt?: string;
  raw?: {
    id?: string;
    beatId?: string;
    status?: string;
    workspaceStatus?: string;
    createdAt?: string;
    createdBy?: string;
    supervisor?: { name?: string };
    assignedEmployees?: { id?: string }[];
  };
}

/**
 * Fallback for backends that do not attach `beat.reports` on `/city/attendance/employee-performance`:
 * map city sweeping records to this employee's assigned beats, respecting segment employee ownership.
 */
export function attachBeatReportsFromVisits(
  row: EmployeePerformanceRow,
  visits: SweepingVisitSummary[],
  beatEmployeeCounts: Record<string, number> = {},
): EmployeePerformanceRow {
  return {
    ...row,
    assignments: row.assignments.map((beat) => {
      if (beat.reports !== undefined) return beat;
      const seen = new Set<string>();
      const matched: EmployeeBeatReport[] = [];
      for (const visit of visits) {
        if (visit.module && visit.module !== 'sweeping') continue;
        const beatId = visit.raw?.beatId || visit.assetId;
        if (beatId !== beat.id) continue;
        const assigned = Array.isArray(visit.raw?.assignedEmployees) ? visit.raw!.assignedEmployees : [];
        if (assigned.length > 0) {
          if (!assigned.some((e) => e.id === row.userId)) continue;
        } else if (beat.segmentCount > 0 && (beatEmployeeCounts[beat.id] ?? 0) > 1) {
          continue;
        }
        const id = String(visit.raw?.id || '').trim();
        if (!id || seen.has(id)) continue;
        seen.add(id);
        matched.push({
          id,
          status: String(visit.raw?.workspaceStatus || visit.raw?.status || visit.status || 'SUBMITTED'),
          createdAt: String(visit.raw?.createdAt || visit.submittedAt || ''),
          submittedByName: visit.raw?.createdBy || visit.raw?.supervisor?.name || null,
          raw: visit.raw,
        });
      }
      matched.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      return { ...beat, reports: matched };
    }),
  };
}
