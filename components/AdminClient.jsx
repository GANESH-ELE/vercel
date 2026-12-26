'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, CheckCircle2, AlertTriangle, Database, Users, Clock, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { useAccount } from './AccountProvider';
import MissingPhotoReport from './MissingPhotoReport';

const fmt = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) : '—');
const ROLE_LABEL = { admin: 'Admin', approved: 'Approved (sees prices)', customer: 'Customer (awaiting approval)' };
const SOURCE_LABEL = { sheet: 'Google Sheet', sanity: 'Sanity CMS', demo: 'Sample data', 'demo-fallback': 'Sample data (Sanity unreachable)' };

export default function AdminClient() {
  const { getToken, refresh } = useAccount();
  const [status, setStatus] = useState(null);
  const [users, setUsers] = useState({ users: [], roles: [], me: '' });
  const [syncing, setSyncing] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [filter, setFilter] = useState('all');

  const authed = useCallback(async (url, init = {}) => {
    const token = await getToken?.();
    return fetch(url, { ...init, cache: 'no-store', headers: { ...(init.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  }, [getToken]);

  const loadAll = useCallback(async () => {
    try {
      const [s, u] = await Promise.all([authed('/api/admin/status'), authed('/api/admin/users')]);
      if (s.ok) setStatus(await s.json());
      if (u.ok) setUsers(await u.json());
    } catch { toast.error('Could not load admin data'); }
  }, [authed]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const syncNow = async () => {
    setSyncing(true);
    try {
      const res = await authed('/api/admin/sync', { method: 'POST' });
      const data = await res.json();
      setLastResult(data);
      if (data.ok) {
        toast.success(`Synced ${data.products} products`, { description: `${data.created} new · ${data.updated} updated · ${data.deleted} removed${data.missing_photo_count ? ` · ${data.missing_photo_count} without a picture` : ''}` });
        refresh?.();
      } else toast.error('Sync failed', { description: data.error });
      loadAll();
    } catch {
      toast.error('Sync failed', { description: 'Network error' });
    } finally { setSyncing(false); }
  };

  const setRole = async (userId, role) => {
    const res = await authed(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) { toast.success('Role updated'); setUsers((u) => ({ ...u, users: u.users.map((x) => (x.user_id === userId ? { ...x, role } : x)) })); }
    else toast.error(data.error || 'Could not change role');
  };

  const st = status?.status;
  const shown = users.users.filter((u) => filter === 'all' || u.role === filter);
  const pending = users.users.filter((u) => u.role === 'customer').length;

  return (
    <div className="container py-8" data-testid="admin-page">
      <h1 className="text-2xl font-extrabold text-foreground sm:text-3xl">Admin</h1>
      <p className="mt-1 text-sm text-muted-foreground">Sync the Google Sheet catalogue and approve customers who may see prices.</p>

      {/* Catalogue sync */}
      <section className="mt-6 rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-foreground"><FileSpreadsheet className="h-5 w-5 text-primary" /> Product catalogue</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Live source: <span className="font-semibold text-foreground" data-testid="admin-source">{SOURCE_LABEL[status?.source] || status?.source || '…'}</span>
              {' · '}Sheet: {status?.sheetConfigured ? <span className="font-semibold text-emerald-600 dark:text-emerald-400">connected</span> : <span className="font-semibold text-amber-600">not connected</span>}
              {' · '}Daily cron: {status?.cronConfigured ? 'on' : 'needs CRON_SECRET on Vercel'}
            </p>
          </div>
          <button
            type="button" onClick={syncNow} disabled={syncing || !status?.sheetConfigured}
            data-testid="admin-sync-now"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} /> {syncing ? 'Syncing…' : 'Sync now'}
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Clock, label: 'Last successful sync', value: fmt(st?.last_success_at) },
            { icon: Database, label: 'Products on site', value: st?.products ?? '—' },
            { icon: CheckCircle2, label: 'With a price', value: st?.priced ?? '—' },
            { icon: RefreshCw, label: 'Last change', value: st?.ok ? `${st.created} new · ${st.updated} upd · ${st.deleted} removed` : '—' },
          ].map((c) => (
            <div key={c.label} className="rounded-xl bg-secondary p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><c.icon className="h-3.5 w-3.5" /> {c.label}</p>
              <p className="mt-1 text-sm font-bold text-foreground">{c.value}</p>
            </div>
          ))}
        </div>

        {(st?.last_error || lastResult?.error) && (
          <p className="mt-4 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300" data-testid="admin-sync-error">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {lastResult?.error || st.last_error}
          </p>
        )}
        {st?.per_tab && (
          <div className="mt-4 flex flex-wrap gap-2">
            {Object.entries(st.per_tab).map(([tab, n]) => (
              <span key={tab} className="rounded-full border border-border px-3 py-1 text-xs text-foreground">{tab}: <b>{n}</b></span>
            ))}
          </div>
        )}
        {st?.warnings?.length > 0 && (
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer font-semibold text-foreground">{st.warning_count} warning{st.warning_count === 1 ? '' : 's'} from the last sync</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">{st.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
          </details>
        )}
        {st?.synced_at && st?.missing_photo_count !== undefined && <MissingPhotoReport items={st.missing_photos || []} count={st.missing_photo_count || 0} syncedAt={st.synced_at} />}
        {!status?.sheetConfigured && (
          <p className="mt-4 text-sm text-muted-foreground">Until the Google Sheet is connected, the site keeps showing the current catalogue.</p>
        )}
      </section>

      {/* Users */}
      <section className="mt-6 rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-foreground"><Users className="h-5 w-5 text-primary" /> Customers &amp; access {pending > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">{pending} awaiting approval</span>}</h2>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-2 text-sm">
            <option value="all">All accounts</option>
            {users.roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r] || r}</option>)}
          </select>
        </div>
        <div className="mt-4 overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[560px] text-sm" data-testid="admin-users-table">
            <thead className="bg-secondary text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="px-4 py-3">Name / email</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Access</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.length === 0 && <tr><td colSpan={3} className="px-4 py-6 text-center text-muted-foreground">No accounts yet.</td></tr>}
              {shown.map((u) => (
                <tr key={u.user_id}>
                  <td className="px-4 py-3"><p className="font-semibold text-foreground">{u.name || '—'}</p><p className="text-xs text-muted-foreground">{u.email}</p></td>
                  <td className="px-4 py-3 text-muted-foreground">{fmt(u.created_at)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role} onChange={(e) => setRole(u.user_id, e.target.value)}
                      disabled={u.user_id === users.me}
                      data-testid={`role-select-${u.user_id}`}
                      className="h-9 rounded-lg border border-border bg-background px-2 text-sm disabled:opacity-60"
                    >
                      {users.roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r] || r}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
