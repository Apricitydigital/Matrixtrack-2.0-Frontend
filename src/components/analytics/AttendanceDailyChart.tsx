import React from 'react';

type Day={date:string;total:number;present:number;absent?:number};
export function AttendanceDailyChart({days,from,to}:{days:Day[];from:string;to:string}) {
  const byDate=new Map(days.map(d=>[String(d.date).slice(0,10),d]));
  const start=Date.parse(`${from}T00:00:00Z`),end=Date.parse(`${to}T00:00:00Z`);
  const count=Math.floor((end-start)/86400000)+1;
  const calendar=Number.isFinite(count)&&count>0&&count<=366;
  const rows=calendar?Array.from({length:count},(_,i)=>{
    const date=new Date(start+i*86400000).toISOString().slice(0,10);
    return {...(byDate.get(date)||{total:0,present:0,absent:0}),date};
  }):days;
  if(!days.length)return <p className="dp-empty">No received attendance dates in this period.</p>;
  const peak=Math.max(1,...rows.map(d=>Number(d.total)||0));
  return <div className="attendance-day-chart-scroll">
    {!calendar&&<p className="dp-note">Showing received dates only for this long date range.</p>}
    <div className="attendance-day-chart" style={{gridTemplateColumns:`repeat(${rows.length}, minmax(18px, 1fr))`,minWidth:rows.length*22}} role="img" aria-label="Daily attendance counts; dates without received data are excluded from averages">
      {rows.map(day=>{const present=Number(day.present)||0,absent=Number(day.absent)||0,total=Number(day.total)||0,other=Math.max(0,total-present-absent);
        const label=new Date(`${day.date}T12:00:00Z`).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'});
        return <div className="attendance-day-chart__day" key={day.date} title={total?`${label}: ${present.toLocaleString('en-IN')} present, ${absent.toLocaleString('en-IN')} absent${other?`, ${other} other`:''}`:`${label}: No received data`}>
          <div className="attendance-day-chart__track">{total>0&&<div className="attendance-day-chart__stack" style={{height:`${Math.max(3,total/peak*100)}%`}}><i className="attendance-day-chart__present" style={{flex:present}}/><i className="attendance-day-chart__absent" style={{flex:absent}}/>{other>0&&<i className="attendance-day-chart__other" style={{flex:other}}/>}</div>}</div><small>{Number(day.date.slice(8,10))}</small>
        </div>;
      })}
    </div>
    <div className="attendance-day-chart__legend"><span><i className="attendance-day-chart__present"/>Present</span><span><i className="attendance-day-chart__absent"/>Absent</span><span><i className="attendance-day-chart__other"/>Other</span><span><i className="attendance-day-chart__missing"/>No received data</span></div>
  </div>;
}
