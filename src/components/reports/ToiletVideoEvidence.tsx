import type { OperationalReport } from '../../types';

const CLEANLINESS_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  CLEAN: { label: 'Clean', color: '#166534', bg: '#dcfce7' },
  ISSUES_FOUND: { label: 'Issues found', color: '#991b1b', bg: '#fee2e2' },
  UNCLEAR: { label: 'Unclear', color: '#92400e', bg: '#fef3c7' },
};

export function ToiletVideoEvidence({ evidence }: { evidence: OperationalReport['videoEvidence'] }) {
  if (!evidence?.url) return null;
  const badge = CLEANLINESS_LABELS[evidence.analysis?.cleanliness] || CLEANLINESS_LABELS.UNCLEAR;
  return <section className="answer-card" aria-label="Toilet inspection video and AI analysis">
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
      <h3 className="report-section-title" style={{ margin: 0 }}>Toilet video · {Math.ceil(evidence.durationSeconds)} sec</h3>
      <span style={{ padding: '2px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, color: badge.color, backgroundColor: badge.bg }}>
        AI: {badge.label}
      </span>
    </div>
    <video controls preload="metadata" playsInline src={evidence.url} style={{ width: '100%', maxHeight: 400, borderRadius: 8 }} />
    <p>{evidence.analysis.summary}</p>
    {!!evidence.analysis.issues.length && <ul>{evidence.analysis.issues.map((issue, index) => <li key={index}>{issue}</li>)}</ul>}
    <small>Based on sampled video frames. Final decision remains with QC.</small>
  </section>;
}
