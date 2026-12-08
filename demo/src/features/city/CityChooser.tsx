import { useId, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { CITY_IDS, type CityId } from '../../config';
import { cityId, cityLabel, cityName } from '../../lib/city';

/** Picking a city reloads with ?city=; zone, ward and inspection pages go to the City overview (their ids differ per city). */
function urlFor(id: CityId) {
  const path = location.pathname.replace(/\/commissioner\/(zone|ward|inspection)\/.*/, '/commissioner');
  return `${path}?city=${id}`;
}

/** "Choose your city" button plus a small list of big one-tap city buttons (native modal dialog: focus trap, Esc to close). */
export function CityChooser({ className, children }: { className: string; children: ReactNode }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const close = () => ref.current?.close();
  const open = () => {
    ref.current?.showModal();
    ref.current?.querySelector<HTMLElement>('[aria-current]')?.focus();
  };
  return (
    <>
      <button type="button" onClick={open} aria-haspopup="dialog" aria-label={t('city.chooseLabel', { city: cityLabel(t) })} className={className}>
        {children}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onClick={(e) => e.target === ref.current && close()}
        className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-2xl bg-card p-0 text-navy shadow-xl backdrop:bg-navy/40 backdrop:backdrop-blur-sm open:animate-scale-in"
      >
        <div className="p-5">
          <h2 id={titleId} className="text-lg font-bold">
            {t('city.choose')}
          </h2>
          <p className="mt-1 text-sm text-muted">{t('city.chooseHint')}</p>
          <ul className="mt-4 grid gap-2">
            {CITY_IDS.map((id) => {
              const current = id === cityId;
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-current={current || undefined}
                    onClick={() => (current ? close() : location.assign(urlFor(id)))}
                    className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-4 py-2 text-left hover:bg-hero ${current ? 'border-navy bg-hero' : 'border-line'}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-semibold">{cityName(id, t)}</span>
                      {id === 'demo' && <span className="block text-xs text-muted">{t('city.default')}</span>}
                    </span>
                    {current && (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-teal-ink">
                        <Check aria-hidden="true" className="size-4" />
                        {t('city.current')}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={close} className="mt-4 w-full rounded-full border border-line px-5 py-2.5 text-sm font-semibold hover:bg-hero">
            {t('city.close')}
          </button>
        </div>
      </dialog>
    </>
  );
}
