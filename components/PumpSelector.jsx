'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Download, Printer, RotateCcw, SlidersHorizontal, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import PriceTag from './PriceTag';
import AddToQuoteButton from './AddToQuoteButton';
import AvailabilityBadge from './AvailabilityBadge';
import { useAccount } from './AccountProvider';
import { productEnquiryUrl } from '@/lib/whatsapp';
import { WHATSAPP_GREEN } from '@/lib/config';
import { ANY, DEFAULT_FILTERS, BODY_OPTIONS, filterPumps, flowAtHead, pumpOptions, phaseLabel, fmtNum, headLabel, bodyLabel } from '@/lib/pumps';
import { parseNumber } from '@/lib/pumps';
import { rangeLabel } from '@/lib/pump-ranges';

const selectCls = 'h-11 w-full rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring';

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

function Select({ value, onChange, options, anyLabel = 'ANY', testId }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={selectCls} data-testid={testId}>
      <option value={ANY}>{anyLabel}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export default function PumpSelector({ pumps = [] }) {
  const { me, prices } = useAccount();
  const [f, setF] = useState(DEFAULT_FILTERS);
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState('');
  const set = (k) => (v) => setF((cur) => ({ ...cur, [k]: v, ...(k === 'type' && v !== 'Monoblock' ? { suction: ANY } : {}) }));

  const opts = useMemo(() => pumpOptions(pumps), [pumps]);
  const shown = useMemo(() => filterPumps(pumps, f), [pumps, f]);
  const chosen = picked.length ? shown.filter((p) => picked.includes(p.slug)) : [];
  const forPdf = chosen.length ? chosen : shown;
  const toggle = (slug) => setPicked((cur) => (cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug]));
  const monoblock = f.type === 'Monoblock';

  const filtersText = [
    f.phase !== ANY && phaseLabel(f.phase), f.type !== ANY && f.type, f.hp !== ANY && `${f.hp} HP`,
    f.head && `delivery head ${f.head} ft`, f.body.length > 0 && `body ${f.body.join(' / ')}`, f.delivery !== ANY && `delivery ${f.delivery}`,
    monoblock && f.suction !== ANY && `suction ${f.suction}`, f.brand !== ANY && f.brand,
  ].filter(Boolean).join(', ');

  async function makePdf(mode) {
    if (!forPdf.length) { toast.error('No pumps to print', { description: 'Change the filters first.' }); return; }
    // Open the window right away (inside the click) so pop-up blockers allow it.
    const win = mode === 'print' ? window.open('', '_blank') : null;
    setBusy(mode);
    try {
      const { buildPumpPdf } = await import('@/lib/pump-pdf');
      const doc = await buildPumpPdf(forPdf, { prices: me?.canSeePrices ? prices : null, filtersText });
      if (mode === 'print') {
        doc.autoPrint();
        const url = doc.output('bloburl');
        if (win) win.location.href = url; else doc.save('pump-comparison.pdf');
      } else {
        doc.save('sri-ganesh-pump-comparison.pdf');
      }
    } catch (e) {
      if (win) win.close();
      toast.error('Could not create the PDF', { description: 'Please try again.' });
    } finally {
      setBusy('');
    }
  }

  if (!pumps.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-10 text-center" data-testid="pump-empty">
        <p className="text-lg font-bold text-foreground">No pumps listed yet</p>
        <p className="mt-1 text-sm text-muted-foreground">Pumps appear here after they are added to the “Domestic Pumps” tab of the product Sheet.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
      <aside className="h-fit rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-28" data-testid="pump-filters">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground"><SlidersHorizontal className="h-4 w-4 text-primary" /> Find your pump</h2>
          <button type="button" onClick={() => { setF(DEFAULT_FILTERS); setPicked([]); }} className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground" data-testid="pump-reset">
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
        <div className="space-y-4">
          <Field label="Phase">
            <Select value={f.phase} onChange={set('phase')} options={opts.phases.map((p) => ({ value: p, label: phaseLabel(p) }))} testId="pump-phase" />
          </Field>
          <Field label="Pump type">
            <Select value={f.type} onChange={set('type')} options={opts.types.map((t) => ({ value: t, label: t }))} testId="pump-type" />
          </Field>
          <Field label="Power (HP)">
            <Select value={f.hp} onChange={set('hp')} options={opts.hps.map((h) => ({ value: String(h), label: `${fmtNum(h)} HP` }))} testId="pump-hp" />
          </Field>
          <Field label="Delivery head (ft)" hint="How high (in feet) the water must be lifted. Pumps that work at this head are shown.">
            <input
              type="number" inputMode="decimal" min="0" placeholder="ANY" value={f.head}
              onChange={(e) => set('head')(e.target.value)} className={selectCls} data-testid="pump-head" aria-label="Delivery head in feet"
            />
          </Field>
          <Field label="Delivery pipe size">
            <Select value={f.delivery} onChange={set('delivery')} options={opts.deliveries.map((d) => ({ value: d, label: d }))} testId="pump-delivery" />
          </Field>
          {monoblock ? (
            <Field label="Suction pipe size" hint="Monoblock pumps only.">
              <Select value={f.suction} onChange={set('suction')} options={opts.suctions.map((d) => ({ value: d, label: d }))} testId="pump-suction" />
            </Field>
          ) : (
            <p className="rounded-lg bg-secondary px-3 py-2 text-xs text-muted-foreground" data-testid="pump-suction-note">Choose pump type “Monoblock” to filter by suction pipe size.</p>
          )}
          <Field label="Body type" hint="Tick none for ANY.">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Body type">
              {BODY_OPTIONS.map((o) => {
                const on = f.body.includes(o.value);
                return (
                  <label key={o.value} className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-semibold ${on ? 'border-primary bg-accent text-primary' : 'border-border bg-background text-foreground hover:bg-secondary'}`}>
                    <input type="checkbox" checked={on} onChange={() => setF((cur) => ({ ...cur, body: on ? cur.body.filter((b) => b !== o.value) : [...cur.body, o.value] }))} className="h-4 w-4 accent-primary" data-testid={`pump-body-${o.value}`} />
                    {o.label}
                  </label>
                );
              })}
            </div>
          </Field>
          <Field label="Brand">
            <Select value={f.brand} onChange={set('brand')} options={opts.brands.map((b) => ({ value: b, label: b }))} testId="pump-brand" />
          </Field>
        </div>
      </aside>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3">
          <p className="text-sm text-foreground" data-testid="pump-count">
            <strong>{shown.length}</strong> pump{shown.length === 1 ? '' : 's'} found
            {picked.length > 0 && <span className="text-muted-foreground"> · {chosen.length} selected</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!shown.length} onClick={() => setPicked(chosen.length === shown.length ? [] : shown.map((p) => p.slug))} className="h-10 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-secondary disabled:opacity-50" data-testid="pump-select-all">
              {chosen.length === shown.length && shown.length > 0 ? 'Unselect all' : 'Select all'}
            </button>
            <button type="button" disabled={!!busy || !shown.length} onClick={() => makePdf('download')} className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary-dark disabled:opacity-50" data-testid="pump-download-pdf">
              <Download className="h-4 w-4" /> {busy === 'download' ? 'Preparing…' : `Download PDF (${forPdf.length})`}
            </button>
            <button type="button" disabled={!!busy || !shown.length} onClick={() => makePdf('print')} className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm font-bold hover:bg-secondary disabled:opacity-50" data-testid="pump-print-pdf">
              <Printer className="h-4 w-4" /> {busy === 'print' ? 'Preparing…' : 'Print'}
            </button>
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center" data-testid="pump-none">
            <p className="text-lg font-bold text-foreground">No pump matches these filters</p>
            <p className="mt-1 text-sm text-muted-foreground">Set some filters to ANY, or ask us on WhatsApp — we can arrange other models.</p>
          </div>
        ) : (
          <ul className="space-y-3" data-testid="pump-results">
            {shown.map((p) => (
              <li key={p.slug} className={`flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:flex-row ${picked.includes(p.slug) ? 'border-primary ring-1 ring-primary' : 'border-border'}`} data-testid={`pump-card-${p.slug}`}>
                <Link href={`/products/${p.slug}`} className="block h-32 w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:h-28 sm:w-28">
                  {p.image ? <img src={p.image} alt={`${p.brand} ${p.name}`} loading="lazy" className="h-full w-full object-cover" /> : null}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-primary">{p.brand}</p>
                      <Link href={`/products/${p.slug}`} className="text-base font-bold text-foreground hover:text-primary">{p.name}</Link>
                    </div>
                    <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-semibold text-foreground">
                      <input type="checkbox" checked={picked.includes(p.slug)} onChange={() => toggle(p.slug)} className="h-4 w-4 accent-primary" data-testid={`pump-pick-${p.slug}`} /> Select
                    </label>
                  </div>
                  <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
                    {[
                      ['Phase', phaseLabel(p.phase)], ['Type', p.type || '—'], ['Power', p.hp != null ? `${fmtNum(p.hp)} HP` : '—'],
                      ['Max head', headLabel(p)], ['Body', bodyLabel(p)], ['Delivery', p.delivery || '—'], ['Suction', p.type === 'Monoblock' ? p.suction || '—' : 'n/a'],
                    ].map(([k, v]) => (
                      <div key={k} className="flex gap-1"><dt className="text-muted-foreground">{k}:</dt><dd className="font-semibold text-foreground">{v}</dd></div>
                    ))}
                  </dl>
                  {(() => {
                    const h = parseNumber(f.head);
                    const lpm = h != null ? flowAtHead(p, h) : null;
                    return (
                      <>
                        {lpm != null && <p className="mt-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400" data-testid={`pump-flow-${p.slug}`}>At {h} ft: {fmtNum(lpm)} LPM</p>}
                        {p.ranges?.length > 0 && (
                          <p className="mt-1 text-[11px] text-muted-foreground" data-testid={`pump-ranges-${p.slug}`}>
                            Delivery range: {p.ranges.map((r) => `${rangeLabel(r)} → ${fmtNum(r.lpm)} LPM`).join('  ·  ')}
                          </p>
                        )}
                      </>
                    );
                  })()}
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <PriceTag slug={p.slug} />
                    <AvailabilityBadge availability={p.availability} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <AddToQuoteButton product={{ slug: p.slug, name: p.name, brandName: p.brand, image: p.image }} />
                    <a href={productEnquiryUrl({ slug: p.slug, name: p.name, brandName: p.brand })} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-bold text-white hover:brightness-95" style={{ backgroundColor: WHATSAPP_GREEN }}>
                      <MessageCircle className="h-4 w-4" /> Enquire on WhatsApp
                    </a>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
