import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { city } from '../../data';
import { fmtDay } from '../../lib/format';
import { GridArt } from '../ui/GridArt';

/** Dark navy hero band: eyebrow, white title and one-line context, with the drawn ward grid at the right. */
export function PageHeader({
  eyebrow,
  title,
  sub,
  children,
}: {
  eyebrow: string;
  title: string;
  /** Replaces the default "Last 7 days" line. */
  sub?: string;
  children?: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  return (
    <header className="band relative overflow-hidden rounded-card p-5 shadow-card sm:p-8">
      <GridArt className="pointer-events-none absolute -right-6 -bottom-8 hidden w-72 opacity-60 md:block lg:w-80" />
      <div className="relative md:max-w-[60%]">
        <p className="text-eyebrow flex items-center gap-2 text-[#9fd8c9]">
          <span aria-hidden="true" className="size-2 rounded-full bg-teal ring-4 ring-teal/25" />
          {eyebrow}
        </p>
        <h1 className="text-page-title mt-2 text-white">{title}</h1>
        <p className="mt-2 text-sm text-white/80 sm:text-base">
          {/* city is unset on the public /book page, which always passes sub. */}
          {sub ?? t('commissioner.window', { days: city.windowDays, from: fmtDay(city.windowDays, i18n.language), to: fmtDay(1, i18n.language) })}
        </p>
        {children && <div className="mt-3">{children}</div>}
      </div>
    </header>
  );
}
