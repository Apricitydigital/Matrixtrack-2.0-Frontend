import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ClipboardCheck, Landmark, type LucideIcon } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { canOpen } from '../../lib/access';

interface Choice {
  to: string;
  key: 'commissioner' | 'ulb';
  icon: LucideIcon;
  primary?: boolean;
}

const CHOICES: Choice[] = [
  { to: '/commissioner', key: 'commissioner', icon: Landmark, primary: true },
  { to: '/ulb', key: 'ulb', icon: ClipboardCheck },
];

export function ViewChoices() {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <section aria-labelledby="choose-view">
      <h2 id="choose-view" className="mb-3 text-eyebrow">
        {t('welcome.chooseView')}
      </h2>
      <ul className="grid gap-3 md:grid-cols-2">
        {CHOICES.filter(({ to }) => user && canOpen(user.role, to, '')).map(({ to, key, icon: Icon, primary }) => (
          <li key={key}>
            <Link
              to={to}
              className={
                'card-link group flex h-full flex-col gap-3 rounded-card border p-5 shadow-card ' +
                (primary
                  ? 'border-navy bg-navy text-white hover:bg-navy-soft'
                  : 'border-line bg-card text-navy hover:border-teal')
              }
            >
              <span className="flex items-center gap-3">
                <span
                  className={
                    'grid size-10 shrink-0 place-items-center rounded-xl ' +
                    (primary ? 'bg-white/10' : 'bg-teal-wash text-teal-ink')
                  }
                >
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <span className="text-base font-semibold">{t(`welcome.${key}.cta`)}</span>
                <ArrowRight
                  aria-hidden="true"
                  className="ml-auto size-5 shrink-0 transition-transform group-hover:translate-x-0.5"
                />
              </span>
              <span className={'text-sm ' + (primary ? 'text-white/85' : 'text-ink')}>
                {t(`welcome.${key}.desc`)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
