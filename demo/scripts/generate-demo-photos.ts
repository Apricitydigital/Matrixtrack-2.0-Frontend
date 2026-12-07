// Writes neutral SVG placeholder "evidence photos" to public/demo-photos/.
// One clean and one not-cleaned scene per module. Every image is stamped "Illustrative photo".
// No people, no faces, no real places.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRng } from './lib/rng';
import { MODULE_IDS, type ModuleId } from '../src/types';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'demo-photos');
const W = 800;
const H = 600;

const sky = `<rect width="${W}" height="${H}" fill="#DCE8EE"/>`;

function stamp(): string {
  return `
  <g font-family="Inter, Arial, sans-serif">
    <rect x="${W - 240}" y="${H - 60}" width="220" height="40" rx="20" fill="#1F3A4D" fill-opacity="0.88"/>
    <text x="${W - 130}" y="${H - 34}" text-anchor="middle" font-size="18" font-weight="600" fill="#FFFFFF">Illustrative photo</text>
  </g>
  <text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="64"
    font-weight="700" fill="#1F3A4D" fill-opacity="0.07" transform="rotate(-18 ${W / 2} ${H / 2})">DEMO PHOTO</text>`;
}

/** Scattered litter pieces inside a box. */
function litter(seed: number, x: number, y: number, w: number, h: number, count: number): string {
  const r = createRng(seed);
  const colors = ['#8A7A5C', '#B9A27A', '#6E6A62', '#C9C2B0', '#9C6B4E', '#E2DCCB'];
  let out = '';
  for (let i = 0; i < count; i++) {
    const cx = Math.round(x + r.next() * w);
    const cy = Math.round(y + r.next() * h);
    const s = Math.round(r.between(6, 16));
    const rot = Math.round(r.between(0, 180));
    out += `<rect x="${cx}" y="${cy}" width="${s}" height="${Math.round(s * 0.6)}" rx="2" fill="${r.pick(colors)}" transform="rotate(${rot} ${cx} ${cy})"/>`;
  }
  return out;
}

function garbageBags(x: number, y: number, n: number): string {
  let out = '';
  for (let i = 0; i < n; i++) {
    const bx = x + i * 46 - (i % 2) * 10;
    const by = y + (i % 2) * 18;
    out += `<ellipse cx="${bx}" cy="${by}" rx="30" ry="24" fill="${i % 2 ? '#4E5A60' : '#5F6B52'}"/>
      <path d="M${bx - 6} ${by - 22} l6 -12 l6 12 z" fill="${i % 2 ? '#4E5A60' : '#5F6B52'}"/>`;
  }
  return out;
}

function buildings(): string {
  return `
  <rect x="0" y="120" width="170" height="230" fill="#C8B9A6"/>
  <rect x="170" y="160" width="140" height="190" fill="#E1D3BC"/>
  <rect x="490" y="140" width="150" height="210" fill="#CFC2AE"/>
  <rect x="640" y="100" width="160" height="250" fill="#BBA990"/>
  ${[0, 1, 2].map((i) => `<rect x="${24 + i * 48}" y="160" width="28" height="36" fill="#9DB4C0"/>`).join('')}
  ${[0, 1].map((i) => `<rect x="${196 + i * 56}" y="200" width="30" height="36" fill="#9DB4C0"/>`).join('')}
  ${[0, 1, 2].map((i) => `<rect x="${666 + i * 44}" y="140" width="26" height="34" fill="#9DB4C0"/>`).join('')}`;
}

function tree(x: number, y: number): string {
  return `<rect x="${x - 5}" y="${y}" width="10" height="50" fill="#7A5E44"/>
    <circle cx="${x}" cy="${y - 10}" r="34" fill="#7FA77A"/>`;
}

const scenes: Record<ModuleId, (dirty: boolean) => string> = {
  sweeping: (dirty) => `
    ${sky}${buildings()}
    <rect x="0" y="350" width="${W}" height="60" fill="#B7B0A3"/>
    <polygon points="0,410 ${W},410 ${W},600 0,600" fill="#8E9094"/>
    <polygon points="380,410 420,410 470,600 330,600" fill="#8E9094"/>
    ${[0, 1, 2, 3].map((i) => `<rect x="${396 - i * 2}" y="${430 + i * 45}" width="${8 + i * 4}" height="24" fill="#E8E4D8"/>`).join('')}
    ${tree(110, 300)}${tree(560, 300)}
    ${dirty ? litter(11, 20, 360, 760, 40, 40) + litter(12, 30, 420, 300, 160, 26) + `<ellipse cx="620" cy="470" rx="60" ry="16" fill="#9C8F7A"/>` : ''}`,

  litter_bins: (dirty) => `
    ${sky}
    <rect x="0" y="0" width="${W}" height="380" fill="#D9CDB8"/>
    <rect x="0" y="380" width="${W}" height="220" fill="#B5AFA4"/>
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<line x1="${i * 120}" y1="380" x2="${i * 120 - 40}" y2="600" stroke="#A39D92" stroke-width="3"/>`).join('')}
    <rect x="330" y="230" width="140" height="190" rx="10" fill="#3F7F6A"/>
    <rect x="318" y="212" width="164" height="28" rx="8" fill="#2F6655"/>
    <rect x="378" y="268" width="44" height="12" rx="6" fill="#2F6655"/>
    <text x="400" y="350" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="700" fill="#E9F2EE">BIN</text>
    ${dirty ? garbageBags(240, 430, 2) + garbageBags(510, 440, 2) + litter(21, 200, 420, 420, 150, 34) + `<path d="M330 214 q30 -40 70 -10 q30 -30 70 10 z" fill="#6A6458"/>` : ''}`,

  toilet: (dirty) => `
    ${sky}
    <rect x="0" y="420" width="${W}" height="180" fill="#B8B2A6"/>
    <rect x="150" y="160" width="500" height="260" fill="#E6DCCB"/>
    <polygon points="130,160 670,160 640,120 160,120" fill="#8C6D58"/>
    <rect x="210" y="250" width="110" height="170" fill="#6F8FA0"/>
    <rect x="480" y="250" width="110" height="170" fill="#6F8FA0"/>
    <rect x="345" y="210" width="110" height="40" rx="6" fill="#1F3A4D"/>
    <text x="400" y="237" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700" fill="#FFFFFF">TOILET</text>
    <rect x="360" y="290" width="80" height="50" fill="#B9CCD6"/>
    ${dirty ? `<ellipse cx="270" cy="450" rx="90" ry="18" fill="#7E8A84" fill-opacity="0.7"/><ellipse cx="540" cy="470" rx="70" ry="14" fill="#7E8A84" fill-opacity="0.7"/>` + litter(31, 170, 425, 460, 120, 30) + `<path d="M150 330 q40 20 60 70 v20 h-60 z" fill="#B7A27E" fill-opacity="0.6"/>` : `${tree(90, 360)}${tree(720, 360)}`}`,

  nala: (dirty) => `
    ${sky}
    <rect x="0" y="200" width="${W}" height="400" fill="#A9B09A"/>
    <polygon points="250,200 550,200 700,600 100,600" fill="#9A9890"/>
    <polygon points="290,200 510,200 640,600 160,600" fill="${dirty ? '#5E6248' : '#5E8FA6'}"/>
    ${[0, 1, 2, 3].map((i) => `<path d="M${300 - i * 30} ${260 + i * 90} q60 -12 ${200 + i * 60} 0" stroke="${dirty ? '#727657' : '#8DB5C7'}" stroke-width="5" fill="none"/>`).join('')}
    ${tree(80, 160)}${tree(720, 170)}
    ${dirty ? litter(41, 220, 260, 360, 320, 46) + garbageBags(330, 420, 2) : ''}`,

  ctu_gvp: (dirty) => `
    ${sky}
    <rect x="0" y="120" width="${W}" height="300" fill="${dirty ? '#C7BBA8' : '#D6E4D2'}"/>
    ${dirty ? '' : `<g>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${110 + i * 145}" cy="250" r="44" fill="${['#E7B45A', '#6AAB9C', '#D07A86', '#8FB3D9', '#B9C97A'][i]}" fill-opacity="0.85"/>`).join('')}</g>`}
    <rect x="0" y="420" width="${W}" height="180" fill="#B8B09F"/>
    ${dirty
      ? `<path d="M180 470 q60 -110 160 -70 q70 -70 150 -10 q90 -20 130 80 z" fill="#857860"/>` + garbageBags(220, 480, 4) + litter(51, 120, 420, 560, 160, 60)
      : [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${90 + i * 110}" y="430" width="70" height="40" rx="6" fill="#8C6D58"/><circle cx="${125 + i * 110}" cy="420" r="24" fill="#7FA77A"/>`).join('')}`,
};

mkdirSync(OUT, { recursive: true });
for (const module of MODULE_IDS) {
  for (const dirty of [false, true]) {
    const name = `${module}-${dirty ? 'not-cleaned' : 'clean'}.svg`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Illustrative photo">
${scenes[module](dirty)}
${stamp()}
</svg>
`;
    writeFileSync(join(OUT, name), svg);
  }
}
console.log(`Wrote ${MODULE_IDS.length * 2} demo photos to public/demo-photos/`);
