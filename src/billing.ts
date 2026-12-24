import { createClient, type Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { rights, type Feature, type Plan } from './plans';

const url: string | undefined = import.meta.env.VITE_SUPABASE_URL;
export const client = url ? createClient(url, import.meta.env.VITE_SUPABASE_ANON_KEY, { auth: { flowType: 'pkce' } }) : undefined;
export type Row = { plan: Plan; status: string; period_end: string | null; cancel_at_end: boolean };

export type Demo = { plan: Plan; interval: 'month' | 'year'; end?: string; status?: 'active' | 'past_due' | 'canceling' | 'expired' } | null;
const readDemo = (): Demo => { try { return JSON.parse(localStorage.getItem('trace-demo') ?? 'null'); } catch { return null; } };

export function useAccount() {
  const [demo, setDemoState] = useState<Demo>(readDemo);
  useEffect(() => {
    const sync = () => setDemoState(readDemo());
    addEventListener('storage', sync);
    return () => removeEventListener('storage', sync);
  }, []);
  const setDemo = (next: Demo) => {
    try { if (next) localStorage.setItem('trace-demo', JSON.stringify(next)); else localStorage.removeItem('trace-demo'); } catch { return; }
    setDemoState(next);
  };
  const [session, setSession] = useState<Session | null>(null);
  const [row, setRow] = useState<Row>();
  useEffect(() => client?.auth.onAuthStateChange((_, s) => setSession(s)).data.subscription.unsubscribe, []);
  useEffect(() => {
    const load = () => { if (session) client!.from('subscriptions').select().maybeSingle().then(({ data }) => setRow(data ?? undefined)); else setRow(undefined); };
    load();
    addEventListener('focus', load);
    return () => removeEventListener('focus', load);
  }, [session?.user.id]);
  const can = (f: Feature) => client ? rights[row?.plan ?? 'free'].includes(f) : !demo || rights[demo.status === 'expired' ? 'free' : demo.plan].includes(f);
  return { session, row, can, demo, setDemo };
}

export async function pay(action: 'checkout' | 'portal', interval?: 'month' | 'year') {
  const { data, error } = await client!.functions.invoke('stripe', { body: { action, interval } });
  if (error || !data?.url) throw new Error('Service de paiement indisponible. Réessayez.');
  location.assign(data.url);
}
