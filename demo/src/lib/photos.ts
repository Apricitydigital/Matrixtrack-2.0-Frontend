import type { AiVerdict, ModuleId, ReportStatus } from '../types';

/**
 * Which placeholder photo to show for a report. Official status decides when there is one;
 * reports still pending review follow the AI suggestion. Photos are AI-generated and stamped "AI-generated demo photo".
 */
export function photoFor(module: ModuleId, status: ReportStatus, ai: AiVerdict): string {
  // Action taken: the report's own photos still show the problem; the fix is in the corrective photo.
  const dirty =
    status === 'not_cleaned' ||
    status === 'action_required' ||
    status === 'escalated' ||
    status === 'action_taken' ||
    (status === 'pending_review' && ai === 'not_cleaned');
  return `${import.meta.env.BASE_URL}demo-photos/${module}-${dirty ? 'not-cleaned' : 'clean'}.jpg`;
}

export const correctivePhoto = (module: ModuleId) => `${import.meta.env.BASE_URL}demo-photos/${module}-clean.jpg`;
