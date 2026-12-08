import type { TFunction } from 'i18next';
import i18n from '../i18n';
import { CITY_IDS, CITY_STORAGE_KEY, type CityId } from '../config';
import { wards, zones } from '../data';

const isCityId = (v: string | null): v is CityId => CITY_IDS.includes(v as CityId);

/** ?city= wins (and is remembered); a bad value means the demo city. Read once: changing city reloads the page. */
function readCity(): CityId {
  const raw = new URLSearchParams(location.search).get('city');
  const q = raw === null || isCityId(raw) ? raw : 'demo';
  try {
    if (isCityId(q)) localStorage.setItem(CITY_STORAGE_KEY, q);
    const s = localStorage.getItem(CITY_STORAGE_KEY);
    return isCityId(s) ? s : 'demo';
  } catch {
    return isCityId(q) ? q : 'demo';
  }
}

export const cityId = readCity();
export const isRealCity = cityId !== 'demo';
/** Only Patna's zones (circles) are real; elsewhere the zone grouping is illustrative. */
export const hasRealZones = () => !!zones?.[0]?.name; // zones is unset on /book before login

export const cityName = (id: CityId, t: TFunction) => (id === 'demo' ? t('app.city') : t(`cities.${id}`));
export const cityLabel = (t: TFunction) => cityName(cityId, t);

export function zoneLabel(n: number, t: TFunction): string {
  const name = zones[n - 1]?.name;
  return name ? (i18n.language === 'hi' ? name.hi : name.en) : t('places.zone', { n });
}

/** Ward name from public records, else "Ward N" (n is the city's own ward number). */
export function wardLabel(n: number, t: TFunction): string {
  return wards.find((w) => w.n === n)?.name ?? t('places.ward', { n });
}
