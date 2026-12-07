/** Static loading placeholder: the label plus pale card shapes, so the page does not jump. Nothing animates. */
export function Skeleton({ label }: { label: string }) {
  return (
    <div role="status" className="space-y-4 sm:space-y-6">
      <p className="text-sm text-muted">{label}</p>
      <div aria-hidden="true" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-card border border-line bg-card" />
        ))}
      </div>
      <div aria-hidden="true" className="h-64 rounded-card border border-line bg-card" />
    </div>
  );
}
