import { useSyncExternalStore } from 'react';
import { SITE_URL } from '../config';
import type { Role } from './access';

export type User = { id: string; role: Role };
export type LoginResult = { ok: true } | { ok: false; reason: 'wrong' | 'locked' | 'network' };
type AuthState = { user: User | null; loading: boolean };

// One shared store: the first component that reads it asks /api/me once.
let state: AuthState = { user: null, loading: true };
let asked = false;
const listeners = new Set<() => void>();
const set = (next: AuthState) => {
  state = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  if (!asked) {
    asked = true;
    void fetchMe();
  }
  return () => listeners.delete(l);
};

/** The logged-in user (null when logged out) and whether the first /api/me check is still running. */
export function useAuth(): AuthState {
  return useSyncExternalStore(subscribe, () => state);
}

export async function fetchMe(): Promise<User | null> {
  let user: User | null = null;
  try {
    const r = await fetch('/api/demo/me', { credentials: 'same-origin' });
    if (r.ok) user = (await r.json()) as User;
  } catch {
    // Offline or no API (vite preview): treat as logged out.
  }
  set({ user, loading: false });
  return user;
}

export async function login(id: string, password: string): Promise<LoginResult> {
  try {
    const r = await fetch('/api/demo/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, password }),
    });
    if (r.ok) {
      set({ user: (await r.json()) as User, loading: false });
      return { ok: true };
    }
    return { ok: false, reason: r.status === 401 ? 'wrong' : r.status === 429 ? 'locked' : 'network' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

export async function logout(): Promise<void> {
  try {
    const r = await fetch('/api/demo/logout', { method: 'POST', credentials: 'same-origin' });
    if (r.ok) location.assign(SITE_URL);
  } catch {
    // Offline: the cookie is still set, so keep showing the user as logged in.
  }
}
