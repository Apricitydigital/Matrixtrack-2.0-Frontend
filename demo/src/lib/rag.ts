// Green / amber / red mean the same thing everywhere: on track, watch, act today.

import { ATTENDANCE_BANDS, CLEAN_BANDS, PERCENT_BANDS, SCORE_BANDS } from '../config';
import type { Rag, ReportStatus } from '../types';

const band = (v: number, b: { green: number; amber: number }): Rag =>
  v >= b.green ? 'green' : v >= b.amber ? 'amber' : 'red';

export const ragForPct = (v: number) => band(v, PERCENT_BANDS);
export const ragForScore = (v: number) => band(v, SCORE_BANDS);
export const ragForAttendance = (v: number) => band(v, ATTENDANCE_BANDS);
export const ragForClean = (v: number) => band(v, CLEAN_BANDS);

/** Light fill + border for map cells; text on top stays navy. */
export const RAG_WASH: Record<Rag, string> = {
  green: 'fill-teal-wash stroke-good',
  amber: 'fill-amber-wash stroke-watch',
  red: 'fill-rose-wash stroke-act',
};

/** Bar segment group for a report status. */
export type StatusGroup = 'good' | 'fixed' | 'watch' | 'act';

export const STATUS_GROUP: Record<ReportStatus, StatusGroup> = {
  cleaned: 'good',
  action_taken: 'fixed',
  pending_review: 'watch',
  not_cleaned: 'act',
  action_required: 'act',
  escalated: 'act',
};

/** Background fill for a status group (bars, legend dots). */
export const GROUP_FILL: Record<StatusGroup, string> = { good: 'bg-good', fixed: 'bg-fixed', watch: 'bg-watch', act: 'bg-act' };

export const RAG_FILL: Record<Rag, string> = { green: 'bg-good', amber: 'bg-watch', red: 'bg-act' };
export const RAG_INK: Record<Rag, string> = { green: 'text-green-ink', amber: 'text-amber-ink', red: 'text-rose-ink' };
