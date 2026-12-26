'use client';

import Link from 'next/link';
import { Lock, Clock, Minus, Plus, Trash2, ClipboardList, MessageCircle } from 'lucide-react';
import { useAccount } from './AccountProvider';
import { useCart } from '@/lib/cart';
import { quotationUrl } from '@/lib/whatsapp';
import { WHATSAPP_GREEN } from '@/lib/config';
import { priceInfo, savingText, cartTotals, formatINR } from '@/lib/pricing';


function Gate({ icon: Icon, title, text, href, cta }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 text-center">
      <Icon className="mx-auto h-10 w-10 text-primary" />
      <h2 className="mt-3 text-xl font-extrabold text-foreground">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
      {href && <Link href={href} className="mt-5 inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-bold text-primary-foreground hover:bg-primary-dark">{cta}</Link>}
    </div>
  );
}

export default function CartClient() {
  const { loaded, signedIn, me, prices } = useAccount();
  const { items, setQty, remove, clear, units } = useCart();

  if (!loaded) return <div className="py-20 text-center text-muted-foreground">Loading your quotation…</div>;
  if (!signedIn) return <Gate icon={Lock} title="Sign in for quotations" text="Quotation carts are for approved customers. Sign in to continue." href="/sign-in" cta="Sign in" />;
  if (!me?.canSeePrices) return <Gate icon={Clock} title="Waiting for approval" text="Your account has not been approved for prices and quotations yet. Message us on WhatsApp and we will approve it quickly." />;

  const lines = items.map((i) => {
    const p = prices?.[i.slug];
    const info = priceInfo(p);
    return { ...i, info, unit: info.hasPrice ? info.selling : null, mrp: info.hasSaving ? info.mrp : null, priceText: p?.text || 'Price on request', total: info.hasPrice ? info.selling * i.qty : null };
  });
  const totals = cartTotals(lines.map((l) => ({ qty: l.qty, info: l.info })));
  const unpriced = lines.filter((l) => l.unit == null).length;

  if (!items.length) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-dashed border-border p-10 text-center" data-testid="cart-empty">
        <ClipboardList className="mx-auto h-10 w-10 text-muted-foreground" />
        <h2 className="mt-3 text-xl font-extrabold text-foreground">Your quotation is empty</h2>
        <p className="mt-1 text-sm text-muted-foreground">Add products with the “Add to quotation” button.</p>
        <Link href="/products" className="mt-5 inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-bold text-primary-foreground hover:bg-primary-dark">Browse products</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card" data-testid="cart-list">
        {lines.map((l) => (
          <li key={l.slug} className="flex flex-wrap items-center gap-3 p-4" data-testid={`cart-line-${l.slug}`}>
            {l.image ? <img src={l.image} alt={l.name} className="h-16 w-16 shrink-0 rounded-lg object-cover" /> : <div className="h-16 w-16 shrink-0 rounded-lg bg-muted" />}
            <div className="min-w-0 flex-1">
              <Link href={`/products/${l.slug}`} className="line-clamp-2 text-sm font-semibold text-foreground hover:text-primary">{l.name}</Link>
              <p className="text-xs text-muted-foreground">{[l.brandName, l.sku && `SKU ${l.sku}`].filter(Boolean).join(' · ')}</p>
              {l.info.hasPrice ? (
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
                  <span className="font-bold text-foreground">{formatINR(l.unit)}</span>
                  {l.mrp != null && <span className="text-xs text-muted-foreground line-through">{formatINR(l.mrp)}</span>}
                  <span className="text-xs text-muted-foreground">each</span>
                  {l.info.hasSaving && <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{savingText(l.info)}</span>}
                </div>
              ) : <p className="mt-1 text-sm text-foreground">{l.priceText}</p>}
            </div>
            <div className="flex items-center gap-1" role="group" aria-label={`Quantity for ${l.name}`}>
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty(l.slug, l.qty - 1)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border hover:bg-secondary"><Minus className="h-4 w-4" /></button>
              <input
                type="number" min={1} inputMode="numeric" value={l.qty} aria-label="Quantity"
                onChange={(e) => setQty(l.slug, e.target.value)}
                className="h-9 w-16 rounded-lg border border-border bg-background text-center text-sm font-semibold"
                data-testid={`cart-qty-${l.slug}`}
              />
              <button type="button" aria-label="Increase quantity" onClick={() => setQty(l.slug, l.qty + 1)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border hover:bg-secondary"><Plus className="h-4 w-4" /></button>
            </div>
            <div className="w-28 text-right text-sm font-extrabold text-foreground">{l.total != null ? formatINR(l.total) : '—'}</div>
            <button type="button" aria-label={`Remove ${l.name}`} onClick={() => remove(l.slug)} className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>

      <aside className="h-fit rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-28">
        <h2 className="text-lg font-extrabold text-foreground">Quotation summary</h2>
        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Items</dt><dd className="font-semibold">{items.length}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Total quantity</dt><dd className="font-semibold">{units}</dd></div>
          {totals.hasSaving && <div className="flex justify-between"><dt className="text-muted-foreground">Total MRP</dt><dd className="text-muted-foreground line-through" data-testid="cart-mrp-total">{formatINR(totals.mrp)}</dd></div>}
          {totals.hasSaving && <div className="flex justify-between font-semibold text-emerald-600 dark:text-emerald-400"><dt>You save</dt><dd data-testid="cart-save-total">{formatINR(totals.save)} ({totals.pct.toFixed(1)}%)</dd></div>}
          <div className="flex justify-between border-t border-border pt-2 text-base"><dt className="font-bold">Estimated total</dt><dd className="font-extrabold" data-testid="cart-total">{formatINR(totals.selling)}</dd></div>
        </dl>
        {unpriced > 0 && <p className="mt-2 text-xs text-muted-foreground">{unpriced} item(s) have no fixed price and are not in the total — we will confirm them on WhatsApp.</p>}
        <p className="mt-2 text-xs text-muted-foreground">Taxes, delivery and stock are confirmed by our team.</p>
        <a
          href={quotationUrl(lines, { customer: me?.name || me?.email || '', totals })}
          target="_blank" rel="noopener noreferrer"
          data-testid="cart-send-whatsapp"
          className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg text-sm font-bold text-white hover:brightness-95"
          style={{ backgroundColor: WHATSAPP_GREEN }}
        >
          <MessageCircle className="h-5 w-5" /> Send quotation on WhatsApp
        </a>
        <button type="button" onClick={clear} className="mt-3 w-full text-center text-xs font-semibold text-muted-foreground hover:text-destructive">Clear quotation</button>
      </aside>
    </div>
  );
}
