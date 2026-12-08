import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import {
  classifyEmployeeBeats,
  selectSweepingBenchmark,
  type EmployeePerformanceData,
} from '../../services/employeePerformance';

const formatMeters = (value: number) =>
  `${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })} m`;

export function SweepingBenchmark({
  cityId,
  from,
  to,
  zoneIds,
  wardIds,
  revision = 0,
  onNavigate,
}: {
  cityId: string;
  from: string;
  to: string;
  zoneIds: string[];
  wardIds: string[];
  revision?: number;
  onNavigate: () => void;
}) {
  const key = JSON.stringify([cityId, from, to, revision]);
  const [read, setRead] = useState<{ key: string; data?: EmployeePerformanceData; error?: string }>({ key: '' });

  useEffect(() => {
    const controller = new AbortController();
    setRead({ key });
    api(`/city/attendance/employee-performance?${new URLSearchParams({ cityId, from, to })}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then((response: EmployeePerformanceData) => {
        if (response.cityId !== cityId || response.from !== from || response.to !== to) {
          throw new Error('Employee data does not match this selection.');
        }
        if (!controller.signal.aborted) {
          setRead({
            key,
            data: {
              ...response,
              employees: response.employees.map((row) =>
                classifyEmployeeBeats(row, response.thresholdMeters),
              ),
            },
          });
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          setRead({
            key,
            error: e instanceof Error ? e.message : 'Unable to load employee allocations.',
          });
        }
      });
    return () => controller.abort();
  }, [key]);

  const data = read.key === key ? read.data : undefined;
  const error = read.key === key ? read.error : undefined;
  const threshold = data?.thresholdMeters ?? 700;
  const summary = selectSweepingBenchmark(data?.employees || [], {
    zoneIds,
    wardIds,
    threshold,
  });

  return (
    <section className="home-section" aria-label="Employee sweeping benchmark">
      <div className="home-section-heading">
        <div>
          <span>SWEEPING BENCHMARK · {threshold} M</span>
          <h2>Employee-wise sweeping coverage vs {threshold} m benchmark</h2>
          <p>
            Compares each employee’s assigned route length per beat against the {threshold} m benchmark; below-benchmark assignments are highlighted.
          </p>
        </div>
        <button onClick={onNavigate}>Employee performance →</button>
      </div>

      {error ? (
        <p role="alert" className="p-5 text-sm text-red-700">
          {error}
        </p>
      ) : !data ? (
        <p role="status" className="p-5 text-sm text-slate-500">
          Loading employee beat allocations…
        </p>
      ) : (
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={`rounded-xl border p-3.5 ${summary.employeesBelow > 0 ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-200'}`}>
              <span className="block text-xs font-medium text-slate-600">Employees below {threshold} m</span>
              <strong className={`block text-2xl font-semibold mt-1 ${summary.employeesBelow > 0 ? 'text-red-700' : 'text-slate-800'}`}>
                {summary.employeesBelow}
              </strong>
              <small className="text-xs text-slate-500">of {summary.employeesInScope} assigned in scope</small>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
              <span className="block text-xs font-medium text-slate-600">Meeting {threshold} m+</span>
              <strong className="block text-2xl font-semibold text-emerald-700 mt-1">
                {summary.employeesMet}
              </strong>
              <small className="text-xs text-slate-500">All measured beats ≥ {threshold} m</small>
            </div>
            <div className={`rounded-xl border p-3.5 ${summary.belowBeats.length > 0 ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-200'}`}>
              <span className="block text-xs font-medium text-slate-600">Beat assignments below {threshold} m</span>
              <strong className={`block text-2xl font-semibold mt-1 ${summary.belowBeats.length > 0 ? 'text-red-700' : 'text-slate-800'}`}>
                {summary.belowBeats.length}
              </strong>
              <small className="text-xs text-slate-500">of {summary.totalAssignments} assigned beats</small>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
              <span className="block text-xs font-medium text-slate-600">Missing route length</span>
              <strong className="block text-2xl font-semibold text-amber-800 mt-1">
                {summary.missingLengthBeats}
              </strong>
              <small className="text-xs text-slate-500">Beats needing length data</small>
            </div>
          </div>

          {summary.belowBeats.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-red-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-red-50/80 text-xs uppercase text-red-900">
                  <tr>
                    <th className="py-2.5 px-3">Employee</th>
                    <th className="py-2.5 px-3">Beat</th>
                    <th className="py-2.5 px-3">Zone · Ward</th>
                    <th className="py-2.5 px-3">Assigned length</th>
                    <th className="py-2.5 px-3">Shortfall</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-100 bg-white">
                  {summary.belowBeats.slice(0, 10).map(({ employee, beat, shortfallMeters }) => (
                    <tr key={`${employee.userId}:${beat.id}`} className="bg-red-50/35 hover:bg-red-50/70">
                      <td className="py-2.5 px-3 font-medium text-slate-900">
                        {employee.name}{' '}
                        {employee.employeeId && (
                          <small className="text-slate-500 font-normal">({employee.employeeId})</small>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800">{beat.name}</td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {beat.zone} · {beat.ward}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-red-700">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-red-100 text-red-800">
                          {formatMeters(beat.meters!)} · Below {threshold} m
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-red-700">
                        -{formatMeters(shortfallMeters)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {summary.belowBeats.length > 10 && (
                <p className="px-3 py-2 text-xs text-red-800 bg-red-50/60 border-t border-red-100">
                  Showing top 10 of {summary.belowBeats.length} below-benchmark assignments. Open Employee performance for the full register.
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No measured assignments below the {threshold} m benchmark in this scope.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
