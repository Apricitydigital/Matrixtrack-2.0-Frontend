/** Support servers predating daily averages using their received-date trend.
 * The baseline excludes status/punch filters so zero-match received days remain
 * in the denominator. No calendar days or absent employees are synthesized.
 */
export function attendanceDashboardQuery({cityId,from,to,page=1,pageSize=10,filters={}}:{cityId:string;from:string;to:string;page?:number;pageSize?:number;filters?:Record<string,string>}) {
  const selected=Object.fromEntries(Object.entries(filters).filter(([,value])=>value).map(([key,value])=>[key,['zoneId','wardId'].includes(key)?Array.from(new Set(value.split(',').map(id=>id.trim()).filter(Boolean))).sort().join(','):value]));
  return new URLSearchParams({cityId,from,to,page:String(page),pageSize:String(pageSize),...selected});
}

export function withAttendanceAverages(data:any, baseline:any=data) {
  if(!data?.summary || data.summary.dailyAverages) return data;
  const days=(baseline?.dailyTrend || []).filter((day:any)=>Number(day.total)>0);
  const recordedDays=days.length;
  const average=(key:string)=>recordedDays?Number(data.summary[key] || 0)/recordedDays:null;
  return {...data,summary:{...data.summary,recordedDays,
    dailyAttendanceRate:recordedDays?days.reduce((sum:number,day:any)=>sum+Number(day.present)/Number(day.total)*100,0)/recordedDays:null,
    dailyAverages:Object.fromEntries(['totalRecords','present','absent','checkedOut','openCheckIns','noPunch'].map(key=>[key,average(key)]))
  }};
}

/** Retain the scope that produced a summary so exports never reuse city-wide
 * attendance as a filtered zone/ward total. */
export function attendanceSummaryForQuery(data:any, query:URLSearchParams) {
  const summary=withAttendanceAverages(data)?.summary;
  if(!summary)return null;
  const ids=(key:string)=>Array.from(new Set((query.get(key)||'').split(',').filter(Boolean))).sort();
  return {...summary,dailyTrend:Array.isArray(data?.dailyTrend)?data.dailyTrend:[],attendanceScope:{cityId:query.get('cityId'),from:query.get('from'),to:query.get('to'),zoneIds:ids('zoneId'),wardIds:ids('wardId')}};
}

export function attendanceMatchesScope(summary:any,cityId:string,from:string,to:string,zoneIds:string[],wardIds:string[]) {
  const scope=summary?.attendanceScope;
  if(!Array.isArray(scope?.zoneIds)||!Array.isArray(scope?.wardIds))return false;
  const ids=(values:string[])=>JSON.stringify(Array.from(new Set(values)).sort());
  return Boolean(scope&&scope.cityId===cityId&&scope.from===from&&scope.to===to&&ids(scope.zoneIds)===ids(zoneIds)&&ids(scope.wardIds)===ids(wardIds));
}
