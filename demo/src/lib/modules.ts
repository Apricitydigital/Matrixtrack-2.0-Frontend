import { Bath, Brush, Sprout, Trash2, Waves, type LucideIcon } from 'lucide-react';
import type { ModuleId } from '../types';

export const MODULE_ICON: Record<ModuleId, LucideIcon> = {
  sweeping: Brush,
  litter_bins: Trash2,
  toilet: Bath,
  nala: Waves,
  ctu_gvp: Sprout,
};

/** Soft tile tint per module (decorative only; the module name is always shown). */
export const MODULE_TINT: Record<ModuleId, string> = {
  sweeping: 'bg-[#eef3f5] text-navy',
  litter_bins: 'bg-amber-wash text-amber-ink',
  toilet: 'bg-[#f1edf7] text-[#5b4a86]',
  nala: 'bg-[#e9f2f7] text-[#2a5f7c]',
  ctu_gvp: 'bg-teal-wash text-teal-ink',
};
