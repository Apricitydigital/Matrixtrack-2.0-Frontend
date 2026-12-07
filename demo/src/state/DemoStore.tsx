import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { getTargetPct, markActionRequired as mark, setTargetPctValue } from './mutations';
import type { Action } from '../types';

interface DemoStore {
  /** Bumps whenever demo data changes, so pages re-render. */
  version: number;
  targetPct: number;
  setTargetPct: (p: number) => void;
  markActionRequired: (inspectionId: string) => Promise<Action | null>;
}

const Ctx = createContext<DemoStore | null>(null);

export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const [targetPct, setPct] = useState(getTargetPct());

  const setTargetPct = useCallback((p: number) => {
    setTargetPctValue(p);
    setPct(p);
    setVersion((v) => v + 1);
  }, []);

  const markActionRequired = useCallback(async (id: string) => {
    const a = await mark(id);
    if (a) setVersion((v) => v + 1);
    return a;
  }, []);

  const value = useMemo(
    () => ({ version, targetPct, setTargetPct, markActionRequired }),
    [version, targetPct, setTargetPct, markActionRequired],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDemoStore(): DemoStore {
  const v = useContext(Ctx);
  if (!v) throw new Error('useDemoStore outside DemoStoreProvider');
  return v;
}
