import type { TFunction } from 'i18next';

const PREFIX_ROLE: Record<string, string> = {
  dar: 'daroga',
  si: 'si',
  ulb: 'ulb_officer',
  iec: 'iec_officer',
  sup: 'supervisor',
  san: 'sanitation_worker',
};

/** "dar-0012" → "Daroga 12". Demo people only ever have role labels, never names. */
export function personLabel(id: string, t: TFunction): string {
  const [prefix, num] = id.split('-');
  const role = PREFIX_ROLE[prefix];
  return role ? t(`people.${role}`, { n: Number(num) }) : id;
}
