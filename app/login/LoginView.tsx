'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Camera, ClipboardCheck, Eye, EyeOff, Info, LoaderCircle, LogIn, TriangleAlert, UsersRound } from 'lucide-react';
import { BrandLogo } from '../../src/components/common/BrandLogo';
import { ThemeToggle } from '../../src/components/common/ThemeToggle';
import './login-v2.css';

// Same photo and credit as the public landing page (public/demo/landmarks, Wikimedia Commons, resized).
const PHOTO = {
  file: '/demo/landmarks/rajwada-indore.jpg',
  author: 'Bernard Gagnon',
  licence: 'CC BY-SA 3.0',
  licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Rajwada_Palace,_Indore.jpg',
};

interface LoginViewProps {
  identifier: string;
  password: string;
  submitting: boolean;
  error: string;
  onIdentifierChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
}

export function LoginView({ identifier, password, submitting, error, onIdentifierChange, onPasswordChange, onSubmit }: LoginViewProps) {
  const [renewPassword, setRenewPassword] = useState(false);
  useEffect(() => { if (error.includes('new password')) setRenewPassword(true); }, [error]);
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const caps = (e: React.KeyboardEvent) => setCapsLock(e.getModifierState('CapsLock'));
  const describedBy = (...ids: (string | false)[]) => ids.filter(Boolean).join(' ') || undefined;

  return (
    <div className="lv2">
      {/* React hoists these into <head>; only this page uses Inter, like the public landing page. */}
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" precedence="default" />

      <div className="lv2-photo" aria-hidden="true"><img src={PHOTO.file} alt="" decoding="async" /></div>

      <header className="lv2-bar">
        <a href="/" className="lv2-brand" aria-label="MatrixTrack 2.0 home">
          <BrandLogo className="lv2-logo" />
          <span>MatrixTrack <b>2.0</b></span>
        </a>
        <a href="/" className="lv2-back"><ArrowLeft size={18} aria-hidden="true" />Back to home</a>
        <ThemeToggle />
      </header>

      <main className="lv2-main">
        <section className="lv2-intro" aria-label="About MatrixTrack 2.0">
          <span className="lv2-eyebrow">Municipal cleanliness monitoring</span>
          <h2>Your city&apos;s field work, with proof, in one place.</h2>
          <ul>
            <li><Camera size={20} aria-hidden="true" />Time-stamped, geo-tagged photo evidence</li>
            <li><ClipboardCheck size={20} aria-hidden="true" />Inspector review and corrective follow-up</li>
            <li><UsersRound size={20} aria-hidden="true" />Staff attendance and ward scores</li>
          </ul>
        </section>

        <section className="lv2-card" aria-labelledby="lv2-title">
          <div className="lv2-card-brand" aria-hidden="true"><BrandLogo className="lv2-logo" /><span>MatrixTrack <b>2.0</b></span></div>
          <h1 id="lv2-title">Sign in</h1>
          <p className="lv2-lead">Use the account your city administrator gave you.</p>

          <form onSubmit={onSubmit} aria-busy={submitting} className="lv2-form">
            <fieldset disabled={submitting}>
              <div className="lv2-field">
                <label htmlFor="lv2-identifier">Email, mobile number or user ID</label>
                <div className="lv2-input">
                  <input id="lv2-identifier" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required
                    value={identifier} onChange={(e) => onIdentifierChange(e.target.value)} aria-describedby={describedBy(!!error && 'lv2-error')} />
                </div>
              </div>

              <div className="lv2-field">
                <label htmlFor="lv2-password">Password</label>
                <div className="lv2-input">
                  <input id="lv2-password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required
                    value={password} onChange={(e) => onPasswordChange(e.target.value)} onKeyDown={caps} onKeyUp={caps} onBlur={() => setCapsLock(false)}
                    aria-describedby={describedBy(!!error && 'lv2-error', capsLock && 'lv2-caps')} />
                  <button type="button" className="lv2-eye" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>
                    {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                  </button>
                </div>
                {capsLock && <div id="lv2-caps" className="lv2-caps" role="status">Caps Lock is on.</div>}
              </div>

              {renewPassword && (
                <div className="lv2-field">
                  <label htmlFor="lv2-new-password">New password</label>
                  <div className="lv2-input">
                    <input id="lv2-new-password" name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required aria-describedby="lv2-new-hint" />
                  </div>
                  <div id="lv2-new-hint" className="lv2-hint-text">At least 12 characters.</div>
                </div>
              )}

              <div id="lv2-error" role="alert" className={error ? 'lv2-error' : 'lv2-sr'}>
                {error && <><TriangleAlert size={20} aria-hidden="true" /><span>{error}</span></>}
              </div>

              <button type="submit" className="lv2-submit" disabled={submitting}>
                {submitting ? <LoaderCircle size={20} className="lv2-spin" aria-hidden="true" /> : <LogIn size={20} aria-hidden="true" />}
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>
            </fieldset>
          </form>

          <div className="lv2-note"><Info size={18} aria-hidden="true" /><span>Demo accounts also sign in here.</span></div>
          <div className="lv2-help">Need help with your account? Contact your city administrator.</div>
        </section>
      </main>

      <footer className="lv2-foot">
        <span>MatrixTrack 2.0 by Human Matrix Securite · Powered by Apricity Digital</span>
        <span>Photo: <a href={PHOTO.sourceUrl} target="_blank" rel="noreferrer">{PHOTO.author}</a>, <a href={PHOTO.licenceUrl} target="_blank" rel="noreferrer">{PHOTO.licence}</a>, resized</span>
      </footer>
    </div>
  );
}
