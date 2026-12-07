import { useRef, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LOGIN_URL } from '../../config';
import { LockKeyhole, LogIn, X } from 'lucide-react';

/** Opens the "Please log in" dialog and remembers which control opened it. */
export function useLoginGate() {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const open = (e: { currentTarget: HTMLElement }) => {
    opener.current = e.currentTarget;
    ref.current?.showModal();
  };
  return { ref, opener, open };
}

/** Native modal dialog: the browser traps focus and closes it on Esc; we return focus to the opener. */
export function LoginGate({ gate }: { gate: { ref: RefObject<HTMLDialogElement | null>; opener: RefObject<HTMLElement | null> } }) {
  const { t } = useTranslation();
  const close = () => gate.ref.current?.close();
  return (
    <dialog
      ref={gate.ref}
      aria-labelledby="gate-title"
      aria-describedby="gate-body"
      onClose={() => gate.opener.current?.focus()}
      // A click on the dimmed backdrop lands on the dialog element itself.
      onClick={(e) => e.target === e.currentTarget && close()}
      className="m-auto w-[min(26rem,calc(100%-2rem))] animate-scale-in overflow-hidden rounded-3xl border-0 bg-card p-0 text-ink shadow-2xl backdrop:bg-navy/45 backdrop:backdrop-blur-[2px]"
    >
      <div className="relative overflow-hidden bg-gradient-to-br from-[#1b2a6b] via-[#1f3a4d] to-[#2e8f7d] px-6 pt-8 pb-7 text-white">
        <LockKeyhole aria-hidden="true" className="absolute -top-6 -right-6 size-40 -rotate-12 text-white/15" />
        <button type="button" onClick={close} aria-label={t('landing.gate.close')} className="tap absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/20 text-white hover:bg-white/30">
          <X aria-hidden="true" className="size-5" />
        </button>
        <span aria-hidden="true" className="grid size-14 place-items-center rounded-2xl bg-white/25 ring-1 ring-white/40">
          <LockKeyhole className="size-7" />
        </span>
        <h2 id="gate-title" className="relative mt-4 pr-8 text-2xl leading-tight font-extrabold text-white">
          {t('landing.gate.title')}
        </h2>
      </div>
      <div className="p-6">
        <p id="gate-body" className="text-lg leading-relaxed text-navy">
          {t('landing.gate.body')}
        </p>
        <a href={LOGIN_URL} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-navy to-[#2a78d6] px-5 font-semibold text-white shadow-lg transition hover:-translate-y-0.5">
          <LogIn aria-hidden="true" className="size-5" />
          {t('landing.login')}
        </a>
      </div>
    </dialog>
  );
}
