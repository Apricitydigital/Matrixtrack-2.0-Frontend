interface BeatEmployee {
  id: string;
  name?: string;
}

interface RegisteredBeat {
  id: string;
  wardId?: string;
  wardName?: string;
  zoneId?: string;
  employees: BeatEmployee[];
}

export interface BeatRegister {
  city: { id: string };
  filters: { wards: { id: string; name: string; zoneId?: string }[] };
  beats: RegisteredBeat[];
}

export function summarizeWardEmployeeBeats(register: BeatRegister) {
  const wards = new Map(register.filters.wards.map(ward => [ward.id, {
    ...ward, total: 0, assigned: 0, pending: 0,
    employees: new Map<string, { id: string; name: string; count: number }>(),
  }]));

  for (const beat of new Map(register.beats.map(beat => [beat.id, beat])).values()) {
    const wardId = beat.wardId || '';
    const ward = wards.get(wardId) ?? {
      id: wardId, name: beat.wardName || 'Ward not recorded', zoneId: beat.zoneId, total: 0, assigned: 0, pending: 0,
      employees: new Map<string, { id: string; name: string; count: number }>(),
    };
    wards.set(wardId, ward);
    const assignees = new Map(beat.employees.filter(employee => employee?.id).map(employee => [employee.id, employee]));
    ward.total++;
    if (assignees.size) ward.assigned++;
    else ward.pending++;

    for (const employee of assignees.values()) {
      const existing = ward.employees.get(employee.id);
      ward.employees.set(employee.id, {
        id: employee.id,
        name: employee.name?.trim() || existing?.name || 'Name unavailable',
        count: (existing?.count ?? 0) + 1,
      });
    }
  }

  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'en', { numeric: true });
  return [...wards.values()].sort(byName).map(ward => ({ ...ward, employees: [...ward.employees.values()].sort(byName) }));
}

export function scopedWardEmployeeBeats(wards: ReturnType<typeof summarizeWardEmployeeBeats>, zoneId: string, wardId: string) {
  const counts = new Map<string, number>();
  let total = 0, assigned = 0, pending = 0;
  for (const ward of wards) {
    if (wardId ? ward.id !== wardId : zoneId && ward.zoneId !== zoneId) continue;
    total += ward.total;
    assigned += ward.assigned;
    pending += ward.pending;
    for (const employee of ward.employees) counts.set(employee.id, (counts.get(employee.id) ?? 0) + employee.count);
  }
  return { total, assigned, pending, counts };
}
