/** Landmark photos for the public landing page, self-hosted in public/landmarks/.
 * Each one checked on Wikimedia Commons (licence, author, source) on 2026-11-27. The files here are resized, compressed
 * adaptations shared under the same licence as the original (the footer says so). Names live in i18n under landing.photo.<id>. */
export interface Landmark {
  id: string;
  file: string;
  author: string;
  licence: string;
  licenceUrl: string;
  sourceUrl: string;
}

const SA3 = 'https://creativecommons.org/licenses/by-sa/3.0';
const SA4 = 'https://creativecommons.org/licenses/by-sa/4.0';
const C = 'https://commons.wikimedia.org/wiki/File:';

export const LANDMARKS = {
  indiaGate: { id: 'indiaGate', file: `${import.meta.env.BASE_URL}landmarks/india-gate-delhi.jpg`, author: 'Yann', licence: 'CC BY-SA 3.0', licenceUrl: SA3, sourceUrl: `${C}India_Gate,_New_Delhi.jpg` },
  taj: { id: 'taj', file: `${import.meta.env.BASE_URL}landmarks/taj-mahal-agra.jpg`, author: 'Yann; edited by King of Hearts', licence: 'CC BY-SA 4.0', licenceUrl: SA4, sourceUrl: `${C}Taj_Mahal,_Agra,_India_edit2.jpg` },
  hawaMahal: { id: 'hawaMahal', file: `${import.meta.env.BASE_URL}landmarks/hawa-mahal-jaipur.jpg`, author: 'Chainwit.', licence: 'CC BY-SA 4.0', licenceUrl: SA4, sourceUrl: `${C}East_facade_Hawa_Mahal_Jaipur_from_ground_level_(July_2022)_-_img_01.jpg` },
  charminar: { id: 'charminar', file: `${import.meta.env.BASE_URL}landmarks/charminar-hyderabad.jpg`, author: 'Rashid Jorvee', licence: 'CC BY-SA 4.0', licenceUrl: SA4, sourceUrl: `${C}Charminar-Hyderabad-Monument.jpg` },
  mysore: { id: 'mysore', file: `${import.meta.env.BASE_URL}landmarks/mysore-palace.jpg`, author: 'Whistleraja', licence: 'CC BY-SA 4.0', licenceUrl: SA4, sourceUrl: `${C}Mysore_Palace_-_Amba_Vilas_Palace.jpg` },
  rajwada: { id: 'rajwada', file: `${import.meta.env.BASE_URL}landmarks/rajwada-indore.jpg`, author: 'Bernard Gagnon', licence: 'CC BY-SA 3.0', licenceUrl: SA3, sourceUrl: `${C}Rajwada_Palace,_Indore.jpg` },
  howrah: { id: 'howrah', file: `${import.meta.env.BASE_URL}landmarks/howrah-bridge-kolkata.jpg`, author: 'Bernard Gagnon', licence: 'CC BY-SA 3.0', licenceUrl: SA3, sourceUrl: `${C}Howrah_Bridge_02.jpg` },
  golghar: { id: 'golghar', file: `${import.meta.env.BASE_URL}landmarks/golghar-patna.jpg`, author: 'Nandanupadhyay', licence: 'CC BY-SA 3.0', licenceUrl: SA3, sourceUrl: `${C}Golghar,_Patna.jpg` },
  gateway: { id: 'gateway', file: `${import.meta.env.BASE_URL}landmarks/gateway-of-india-mumbai.jpg`, author: 'Joe Ravi', licence: 'CC BY-SA 3.0', licenceUrl: SA3, sourceUrl: `${C}Gateway_Of_India.jpg` },
  goldenTemple: { id: 'goldenTemple', file: `${import.meta.env.BASE_URL}landmarks/golden-temple-amritsar.jpg`, author: 'Bernard Gagnon', licence: 'CC BY-SA 4.0', licenceUrl: SA4, sourceUrl: `${C}Golden_Temple,_Amritsar_01.jpg` },
} satisfies Record<string, Landmark>;

/** Hero slides, in order. The other photos sit behind the scroll sections. */
export const HERO_SLIDES: Landmark[] = [LANDMARKS.indiaGate, LANDMARKS.taj, LANDMARKS.hawaMahal, LANDMARKS.charminar, LANDMARKS.mysore];
