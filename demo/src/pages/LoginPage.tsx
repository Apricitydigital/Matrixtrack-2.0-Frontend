import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, Info, LogIn } from 'lucide-react';
import { LANDMARKS } from '../data/landmarks';
import { LandingBar } from '../features/landing/LandingBar';
import { PhotoBg } from '../features/landing/PhotoBg';
import { login, useAuth } from '../lib/auth';
import { safeNext } from '../lib/access';

const field = 'block h-12 w-full rounded-xl border border-line bg-card px-3.5 text-base text-navy';

export default function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(params.get('ended') ? t('login.ended') : '');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setMessage('');
    const result = await login(String(data.get('userId') ?? '').trim(), String(data.get('password') ?? ''));
    setBusy(false);
    if (result.ok) navigate(next, { replace: true });
    else setMessage(t(`login.error.${result.reason}`));
  };

  if (user) return <Navigate to={next} replace />;

  return (
    <div className="flex min-h-dvh flex-col">
      <LandingBar onLoginPage />
      <main id="main" className="relative isolate flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <PhotoBg photo={LANDMARKS.rajwada} tone="dark" />
        <div className="w-full max-w-md animate-fade-up rounded-card border border-line bg-card p-6 shadow-card-hover sm:p-8">
          <h1 className="text-3xl font-extrabold tracking-tight">{t('login.title')}</h1>
          <p className="mt-2 leading-relaxed">{t('login.intro')}</p>
          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <label className="block font-semibold text-navy">
              {t('login.userId')}
              <input name="userId" autoComplete="username" required className={`${field} mt-1.5`} />
            </label>
            <div>
              <label htmlFor="password" className="block font-semibold text-navy">
                {t('login.password')}
              </label>
              <div className="relative mt-1.5">
                <input id="password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required className={`${field} pr-14`} />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-pressed={show}
                  aria-label={t('login.showPassword')}
                  className="absolute top-1/2 right-0.5 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-navy hover:bg-hero"
                >
                  {show ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy px-5 text-lg font-bold text-white disabled:opacity-60">
              <LogIn aria-hidden="true" className="size-5" />
              {t('login.submit')}
            </button>
            <p role="status" className={message ? 'flex items-start gap-2 rounded-xl bg-amber-wash px-3.5 py-3 text-sm font-medium text-amber-ink' : 'sr-only'}>
              {message && <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
              {message}
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
