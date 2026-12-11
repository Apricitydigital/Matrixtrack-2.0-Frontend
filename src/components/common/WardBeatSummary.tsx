import React, { useEffect, useMemo, useState } from 'react';
import { api, todayIST } from '../../services/api';
import { scopedWardEmployeeBeats, summarizeWardEmployeeBeats, type BeatRegister } from '../../services/wardEmployeeBeats';

type WardBeats = ReturnType<typeof summarizeWardEmployeeBeats>;

export function useWardBeatRegister(cityId: string | undefined, revision: number, zoneId: string, wardId: string) {
  const key = JSON.stringify([cityId, revision]);
  const [read, setRead] = useState<{ key: string; wards?: WardBeats; failed?: boolean }>();
  const wards = read?.key === key ? read.wards : undefined;
  const failed = read?.key === key && read.failed;

  useEffect(() => {
    if (!cityId) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ date: todayIST(), cityId });
    api<BeatRegister>(`/city/dashboard/operations-map?${query}`, { signal: controller.signal, cache: revision ? 'no-store' : undefined })
      .then(register => {
        if (register?.city?.id !== cityId || !Array.isArray(register.filters?.wards)
          || !Array.isArray(register.beats) || register.beats.some(beat => !beat?.id || !Array.isArray(beat.employees))) {
          throw new Error('Incomplete beat register.');
        }
        if (!controller.signal.aborted) setRead({ key, wards: summarizeWardEmployeeBeats(register) });
      })
      .catch(() => { if (!controller.signal.aborted) setRead({ key, failed: true }); });
    return () => controller.abort();
  }, [cityId, key, revision]);

  const scope = useMemo(() => wards && scopedWardEmployeeBeats(wards, zoneId, wardId), [wards, zoneId, wardId]);
  return { scope, failed };
}

export function WardBeatSummary({ scope, failed, area }: { scope?: ReturnType<typeof scopedWardEmployeeBeats>; failed?: boolean; area: string }) {
  return <div className="ep-ward-summary" aria-label={`Current sweeping beats in ${area}`} role="status">
    {scope ? <>
      <div className="ep-ward-scope"><strong>{area}</strong><small>Current sweeping beats</small></div>
      <dl className="ep-ward-counts">
        <div><dt>Total beats</dt><dd>{scope.total.toLocaleString('en-IN')}</dd></div>
        <div><dt>Assigned beats</dt><dd>{scope.assigned.toLocaleString('en-IN')}</dd></div>
        <div data-pending={scope.pending > 0}><dt title="Beats with no employee assigned">Pending assignment</dt><dd>{scope.pending.toLocaleString('en-IN')}</dd></div>
      </dl>
    </> : <span>{failed ? 'Beat counts unavailable. Use Refresh to try again.' : 'Loading current beat counts…'}</span>}
  </div>;
}
