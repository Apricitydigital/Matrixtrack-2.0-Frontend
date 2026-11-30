'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoginView } from './LoginView';
import { initializeTheme } from '../../src/components/common/ThemeToggle';
import { matrixStore } from '../../src/services/store';

// A demo account has the word "demo" at the start or end of the name before the @ (demo.sunil, parth.demo@gmail.com),
// or at the end of the whole ID (x@demo). "demonstrator" does not count.
// Real accounts never reach the demo system, and demo accounts never reach the real backend.
const isDemoId = (id: string) => [id.split('@')[0], id].some((s) => /^demo(?![a-z0-9])|(?<![a-z0-9])demo$/i.test(s));

export default function LoginClient() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    initializeTheme();
    if (new URLSearchParams(location.search).has('ended')) setError('Session expired. Please sign in again.');
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    const id = identifier.trim();
    try {
      if (isDemoId(id)) {
        const r = await fetch('/api/demo/login', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, password }) });
        if (!r.ok) throw new Error(r.status === 401 ? 'Wrong user ID or password' : r.status === 429 ? 'Too many attempts. Try again later.' : 'Demo sign in is not available right now.');
        location.assign('/demo/');
        return;
      }
      await matrixStore.login(id, password, String(new FormData(event.currentTarget as HTMLFormElement).get('newPassword') || '') || undefined);
      setPassword('');
      router.push('/portal');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LoginView identifier={identifier} password={password} submitting={submitting} error={error}
      onIdentifierChange={(v) => { setIdentifier(v); setError(''); }}
      onPasswordChange={(v) => { setPassword(v); setError(''); }} onSubmit={submit} />
  );
}
