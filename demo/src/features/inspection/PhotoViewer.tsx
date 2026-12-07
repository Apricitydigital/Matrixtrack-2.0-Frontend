import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Simple photo viewer for an inspection's evidence (demo photos are illustrations). */
export function PhotoViewer({ src, count, altFor }: { src: string; count: number; altFor: (i: number) => string }) {
  const { t } = useTranslation();
  const [i, setI] = useState(0);
  const go = (d: number) => setI((v) => (v + d + count) % count);
  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl border border-line bg-hero p-1.5 shadow-card">
        <img src={src} alt={altFor(i + 1)} className="aspect-[4/3] w-full rounded-xl object-cover" />
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={t('inspection.photos.prev')}
              className="absolute top-1/2 left-2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy shadow hover:bg-white"
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t('inspection.photos.next')}
              className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy shadow hover:bg-white"
            >
              <ChevronRight aria-hidden="true" className="size-5" />
            </button>
          </>
        )}
        <span className="absolute top-4 left-4 rounded-full bg-navy/85 px-2.5 py-1 text-xs font-medium text-white" aria-live="polite">
          {t('inspection.photos.count', { i: i + 1, n: count })}
        </span>
      </div>
      {count > 1 && (
        <div className="mt-2 flex gap-2">
          {Array.from({ length: count }, (_, k) => (
            <button
              key={k}
              type="button"
              onClick={() => setI(k)}
              aria-label={t('inspection.photos.count', { i: k + 1, n: count })}
              aria-current={i === k}
              className={`h-14 w-18 min-w-0 shrink overflow-hidden rounded-lg border-2 shadow-sm ${i === k ? 'border-navy ring-2 ring-teal/40' : 'border-transparent opacity-70 hover:opacity-100'}`}
            >
              <img src={src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
