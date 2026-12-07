// Geometry for the drawn demo maps. The demo city is a grid of 1 km ward cells;
// positions are metres from the city's south-west corner (y grows north).

import { city, wards } from '../../data';
import type { Pos, Ward } from '../../types';

export const CELL = city.wardCell;
export const COLS = Math.max(...wards.map((w) => w.grid.col)) + 1;
export const ROWS = Math.max(...wards.map((w) => w.grid.row)) + 1;

/** SVG coordinates (y grows down) for a city position. */
export const toSvg = (p: Pos) => ({ x: p.x, y: ROWS * CELL - p.y });

/** Top-left SVG corner of a ward cell. */
export const cellOrigin = (w: Ward) => ({ x: w.grid.col * CELL, y: (ROWS - 1 - w.grid.row) * CELL });

const wardAt = new Map(wards.map((w) => [`${w.grid.col},${w.grid.row}`, w]));
export const wardAtCell = (col: number, row: number) => wardAt.get(`${col},${row}`);

/** Outline segments between cells of different zones (and the city edge), in SVG coordinates. */
export function zoneBorders(): { x1: number; y1: number; x2: number; y2: number }[] {
  const out: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (const w of wards) {
    const o = cellOrigin(w);
    const n = wardAtCell(w.grid.col, w.grid.row + 1);
    const s = wardAtCell(w.grid.col, w.grid.row - 1);
    const e = wardAtCell(w.grid.col + 1, w.grid.row);
    const west = wardAtCell(w.grid.col - 1, w.grid.row);
    if (!n || n.zoneId !== w.zoneId) out.push({ x1: o.x, y1: o.y, x2: o.x + CELL, y2: o.y });
    if (!s || s.zoneId !== w.zoneId) out.push({ x1: o.x, y1: o.y + CELL, x2: o.x + CELL, y2: o.y + CELL });
    if (!e || e.zoneId !== w.zoneId) out.push({ x1: o.x + CELL, y1: o.y, x2: o.x + CELL, y2: o.y + CELL });
    if (!west || west.zoneId !== w.zoneId) out.push({ x1: o.x, y1: o.y, x2: o.x, y2: o.y + CELL });
  }
  return out;
}

export const distanceM = (a: Pos, b: Pos) => Math.round(Math.hypot(a.x - b.x, a.y - b.y));
