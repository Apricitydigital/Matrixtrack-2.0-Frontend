import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

/** Card-header link, as on the real dashboard ("All zones ↗", "All inspections ↗"). */
export function AsideLink({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1.5 rounded-md text-sm text-steel hover:text-navy hover:underline sm:text-base">
      {children}
      <ArrowUpRight aria-hidden="true" className="size-4" />
    </Link>
  );
}
