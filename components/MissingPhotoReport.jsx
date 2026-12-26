'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ImageOff, Copy, Download, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

// Admin report: products whose image_ref is empty in the Google Sheet (as of the last sync).
export default function MissingPhotoReport({ items = [], count = 0, syncedAt = '' }) {
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? items.filter((i) => `${i.name} ${i.product_id} ${i.tab} ${i.brand}`.toLowerCase().includes(t)) : items;
  }, [items, q]);

  const asText = () => items.map((i) => `${i.product_id}\t${i.name}\t${i.tab}\trow ${i.row}`).join('\n');
  const copy = async () => {
    try { await navigator.clipboard.writeText(`product_id\tname\ttab\tsheet_row\n${asText()}`); toast.success('List copied', { description: 'Paste it into WhatsApp, Notes or a Sheet.' }); }
    catch { toast.error('Could not copy — use Download instead.'); }
  };
  const download = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = ['product_id,name,tab,sheet_row,brand', ...items.map((i) => [i.product_id, i.name, i.tab, i.row, i.brand].map(esc).join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'products-without-picture.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  if (!count) {
    return (
      <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" data-testid="missing-photos-ok">
        <CheckCircle2 className="h-4 w-4 shrink-0" /> Every product has a picture in the Sheet.
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-xl border border-border p-4" data-testid="missing-photos">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <ImageOff className="h-4 w-4 text-amber-600" /> Products without a picture
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300" data-testid="missing-photos-count">{count}</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={copy} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold hover:bg-secondary" data-testid="missing-photos-copy"><Copy className="h-3.5 w-3.5" /> Copy list</button>
          <button type="button" onClick={download} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold hover:bg-secondary" data-testid="missing-photos-csv"><Download className="h-3.5 w-3.5" /> Download CSV</button>
        </div>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">These rows have an empty <b>image_ref</b> cell in the Google Sheet{syncedAt ? ` (checked at the last sync)` : ''}. Add a picture link, then press Sync now.</p>
      {items.length > 8 && (
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, ID or tab…" className="mt-3 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm sm:max-w-xs" aria-label="Search products without picture" />
      )}
      <div className="mt-3 max-h-80 overflow-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-secondary text-xs uppercase tracking-wide text-muted-foreground">
            <tr><th className="px-3 py-2">Product</th><th className="px-3 py-2">Product ID</th><th className="px-3 py-2">Tab</th><th className="px-3 py-2">Sheet row</th></tr>
          </thead>
          <tbody>
            {shown.map((i) => (
              <tr key={i.product_id} className="border-t border-border" data-testid={`missing-photo-${i.product_id}`}>
                <td className="px-3 py-2 font-medium text-foreground">{i.slug ? <Link href={`/products/${i.slug}`} className="hover:text-primary hover:underline" target="_blank">{i.name}</Link> : i.name}</td>
                <td className="px-3 py-2 font-mono text-xs">{i.product_id}</td>
                <td className="px-3 py-2">{i.tab}</td>
                <td className="px-3 py-2">{i.row}</td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={4} className="px-3 py-4 text-center text-muted-foreground">No match.</td></tr>}
          </tbody>
        </table>
      </div>
      {count > items.length && <p className="mt-2 text-xs text-muted-foreground">Showing the first {items.length} of {count}. Fix these, sync, and the next ones appear.</p>}
    </div>
  );
}
