import { useEffect, useState } from 'react';
import { supabaseConfigured } from '../lib/supabase';

type Status = { state: 'unconfigured' } | { state: 'checking' } | { state: 'ok' } | { state: 'error'; message: string };

export function SupabaseStatus() {
  const [status, setStatus] = useState<Status>(supabaseConfigured ? { state: 'checking' } : { state: 'unconfigured' });

  useEffect(() => {
    if (!supabaseConfigured) return;
    // getSession hits nothing remotely; ask the auth server for its settings instead.
    const url = import.meta.env.VITE_SUPABASE_URL as string;
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string } })
      .then((r) => (r.ok ? setStatus({ state: 'ok' }) : setStatus({ state: 'error', message: `HTTP ${r.status}` })))
      .catch((e) => setStatus({ state: 'error', message: String(e) }));
  }, []);

  return (
    <section>
      <h2>Supabase</h2>
      {status.state === 'unconfigured' && (
        <p className="muted">
          Not configured yet. Copy <code>.env.example</code> to <code>.env.local</code> and fill in your project URL and
          anon key.
        </p>
      )}
      {status.state === 'checking' && <p className="muted">Checking connection…</p>}
      {status.state === 'ok' && <p className="ok">Connected to the auth server.</p>}
      {status.state === 'error' && <p className="bad">Could not reach Supabase: {status.message}</p>}
    </section>
  );
}
