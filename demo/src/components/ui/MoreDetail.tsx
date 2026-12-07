import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';

/**
 * Keeps senior-officer pages short: the operating detail sits behind one button and is
 * only rendered when opened (which also keeps charts and long tables off the first load).
 */
export function MoreDetail({ contains, children }: { contains: string; children: ReactNode }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section className="space-y-4 sm:space-y-6">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="card-link flex w-full items-center gap-3 rounded-card border border-line bg-card px-5 py-4 text-left shadow-card hover:border-teal"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-navy">{open ? t('more.hide') : t('more.show')}</span>
          <span className="mt-0.5 block text-sm text-ink">{contains}</span>
        </span>
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-hero text-navy">
          <ChevronDown className={`size-5 transition-transform duration-200 ease-soft ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>
      <div id={id} hidden={!open} className="space-y-4 motion-safe:animate-fade-up sm:space-y-6">
        {open && children}
      </div>
    </section>
  );
}
