'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoginView } from './LoginView';
import { initializeTheme } from '../../src/components/common/ThemeToggle';
import { matrixStore } from '../../src/services/store';
// One rule, shared with the demo login (exported from the demo repo): demo IDs never reach the real backend, real IDs never reach the demo.
import { isDemoId } from '../../demo/src/lib/access';

// Same text as the real backend's 401, so the message never tells which system an ID belongs to.
const WRONG = 'Invalid email, mobile number or password';

export default function LoginClient() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    initializeTheme();
    // Warm the dashboard bundle while the user types, so the jump after sign-in is instant.
    router.prefetch('/'); void import('../../src/App');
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
        if (!r.ok) throw new Error(r.status === 401 ? WRONG : r.status === 429 ? 'Too many attempts. Try again later.' : 'Demo sign in is not available right now.');
        location.assign('/demo/');
        return;
      }
      await matrixStore.login(id, password, String(new FormData(event.currentTarget as HTMLFormElement).get('newPassword') || '') || undefined);
      // Keep the spinner on (no finally reset) until the dashboard replaces this page.
      // Fixed destinations (no ?next=): "/" is the real app now that mt_portal is set; it adds #comm_dashboard / #ulb_dashboard.
      router.push('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign in failed.');
      setSubmitting(false);
    }
  };

  return (
    <LoginView identifier={identifier} password={password} submitting={submitting} error={error}
      onIdentifierChange={(v) => { setIdentifier(v); setError(''); }}
      onPasswordChange={(v) => { setPassword(v); setError(''); }} onSubmit={submit} />
  );
}
