'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { GitCompare, Plus, Search, Trash2, X, Share2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import AvailabilityBadge from './AvailabilityBadge';
import WhatsAppButton from './WhatsAppButton';
import PriceTag from './PriceTag';
import { useCompare, toCompareItem, COMPARE_MAX } from '@/lib/compare';
import { filterProductsByQuery } from '@/lib/data';
import { productEnquiryUrl, compareEnquiryUrl } from '@/lib/whatsapp';
import { cn } from '@/lib/utils';

const norm = (v) => String(v ?? '').trim().toLowerCase();

// Search-and-add picker for the compare page.
function ProductPicker({ products, exclude, onPick, categories, brands }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const results = useMemo(() => {
    const base = q.trim() ? filterProductsByQuery(products, q, { categories, brands }) : products;
    return base.filter((p) => !exclude.includes(p.slug)).slice(0, 8);
  }, [q, products, exclude, categories, brands]);

  return (
    <div ref={ref} className="relative w-full">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Search a product to add…"
        data-testid="compare-picker-input"
        className="h-11 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/40"
      />
      {open && (
        <ul className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-border bg-popover py-1 shadow-2xl" data-testid="compare-picker-results">
          {results.length === 0 && <li className="px-4 py-3 text-sm text-muted-foreground">No products found.</li>}
          {results.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => { onPick(p); setQ(''); setOpen(false); }}
                className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-secondary"
              >
                <img src={p.image} alt={p.name} className="h-9 w-9 shrink-0 rounded object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{p.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{p.brandName} · {p.categoryName}</span>
                </span>
                <Plus className="h-4 w-4 shrink-0 text-primary" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function CompareClient({ products = [], categories = [], brands = [] }) {
  const sp = useSearchParams();
  const { items, setAll, remove, clear } = useCompare();
  const [hydrated, setHydrated] = useState(false);
  const [highlight, setHighlight] = useState(true);
  const [onlyDiff, setOnlyDiff] = useState(false);
  const bySlug = useMemo(() => Object.fromEntries(products.map((p) => [p.slug, p])), [products]);

  // First load: a shared link (?p=a,b,c) replaces the stored selection.
  useEffect(() => {
    const fromUrl = (sp.get('p') || '').split(',').map((s) => s.trim()).filter((s) => bySlug[s]);
    if (fromUrl.length) setAll(fromUrl.slice(0, COMPARE_MAX).map((s) => toCompareItem(bySlug[s])));
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = useMemo(() => items.map((i) => bySlug[i.slug]).filter(Boolean), [items, bySlug]);

  // Keep the URL shareable. Uses history.replaceState (no server round-trip)
  // and only when the slug list actually changes, so it can never loop.
  const slugKey = selected.map((p) => p.slug).join(',');
  useEffect(() => {
    if (!hydrated) return;
    const target = slugKey ? `/compare?p=${slugKey}` : '/compare';
    if (`${window.location.pathname}${window.location.search}` !== target) {
      window.history.replaceState(window.history.state, '', target);
    }
  }, [slugKey, hydrated]);

  const add = (p) => {
    if (selected.length >= COMPARE_MAX) return toast.error(`You can compare up to ${COMPARE_MAX} products`);
    setAll([...items, toCompareItem(p)]);
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Compare link copied');
    } catch {
      toast.error('Could not copy link');
    }
  };

  // Build rows
  const rows = useMemo(() => {
    const overview = [
      { label: 'Brand', get: (p) => p.brandName, href: (p) => `/brands/${p.brand}` },
      { label: 'Price', get: () => '', render: (p) => <PriceTag slug={p.slug} /> },
      { label: 'Category', get: (p) => p.categoryName, href: (p) => `/categories/${p.category}` },
      { label: 'Sub-category', get: (p) => p.subcategory },
      { label: 'Availability', get: (p) => p.availability, render: (p) => <AvailabilityBadge availability={p.availability} /> },
      { label: 'SKU', get: (p) => p.sku },
      { label: 'Product Code', get: (p) => p.productCode },
    ];
    const labels = [];
    selected.forEach((p) => (p.specifications || []).forEach((s) => {
      if (!labels.some((l) => norm(l) === norm(s.label))) labels.push(s.label);
    }));
    const specRows = labels.map((label) => ({
      label,
      get: (p) => (p.specifications || []).find((s) => norm(s.label) === norm(label))?.value,
    }));
    return { overview, specRows };
  }, [selected]);

  const isDiff = (row) => {
    if (selected.length < 2) return false;
    const vals = selected.map((p) => norm(row.get(p)));
    return new Set(vals).size > 1;
  };

  const colCount = selected.length + (selected.length < COMPARE_MAX ? 1 : 0);
  const gridMinWidth = 170 + colCount * 230;

  const renderRow = (row) => {
    const diff = isDiff(row);
    if (onlyDiff && !diff) return null;
    return (
      <tr key={row.label} className="divide-x divide-border">
        <th scope="row" className="sticky left-0 z-10 w-[170px] bg-secondary px-4 py-3 text-left align-top text-sm font-semibold text-foreground">{row.label}</th>
        {selected.map((p) => {
          const v = row.get(p);
          return (
            <td key={p.slug} className={cn('px-4 py-3 align-top text-sm text-foreground', highlight && diff ? 'bg-primary/10 font-semibold' : 'bg-card')}>
              {row.render ? row.render(p) : v ? (row.href ? <Link href={row.href(p)} className="text-primary hover:underline">{v}</Link> : v) : <span className="text-muted-foreground">—</span>}
            </td>
          );
        })}
        {selected.length < COMPARE_MAX && <td className="bg-card" />}
      </tr>
    );
  };

  const sectionRow = (title) => (
    <tr>
      <th colSpan={colCount + 1} className="sticky left-0 bg-background px-4 pb-2 pt-6 text-left text-xs font-bold uppercase tracking-wide text-primary">{title}</th>
    </tr>
  );

  return (
    <div data-testid="compare-page">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-foreground sm:text-3xl">
            <GitCompare className="h-7 w-7 text-primary" /> Compare Products
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Select up to {COMPARE_MAX} products to see specifications side by side. <span className="font-semibold text-foreground" data-testid="compare-count">{selected.length}/{COMPARE_MAX}</span> selected.
          </p>
        </div>
        {selected.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={share} className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-secondary"><Share2 className="h-4 w-4" /> Share</button>
            <button type="button" onClick={clear} data-testid="compare-clear" className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-secondary"><Trash2 className="h-4 w-4" /> Clear all</button>
            <WhatsAppButton href={compareEnquiryUrl(selected)} size="default">Enquire about all</WhatsAppButton>
          </div>
        )}
      </div>

      {!hydrated ? (
        <div className="py-20 text-center text-muted-foreground">Loading…</div>
      ) : selected.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-secondary p-8 text-center" data-testid="compare-empty">
          <GitCompare className="mx-auto h-10 w-10 text-primary" />
          <h2 className="mt-3 text-lg font-bold text-foreground">No products selected yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">Tick “Compare” on any product card, or search below to add up to {COMPARE_MAX} products.</p>
          <div className="mx-auto mt-5 max-w-md text-left">
            <ProductPicker products={products} exclude={[]} onPick={add} categories={categories} brands={brands} />
          </div>
          <Link href="/products" className="mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary-dark">Browse products</Link>
        </div>
      ) : (
        <>
          {selected.length < COMPARE_MAX && (
            <div className="mt-6 flex flex-col gap-2 rounded-xl border border-border bg-secondary p-4 sm:flex-row sm:items-center">
              <span className="shrink-0 text-sm font-semibold text-foreground"><Plus className="mr-1 inline h-4 w-4 text-primary" />Add product ({selected.length}/{COMPARE_MAX})</span>
              <div className="flex-1 sm:max-w-md">
                <ProductPicker products={products} exclude={selected.map((p) => p.slug)} onPick={add} categories={categories} brands={brands} />
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={highlight} onChange={(e) => setHighlight(e.target.checked)} className="h-4 w-4 accent-[hsl(var(--primary))]" data-testid="compare-highlight" />
              Highlight differences
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} className="h-4 w-4 accent-[hsl(var(--primary))]" data-testid="compare-only-diff" />
              Show only differences
            </label>
            {selected.length < 2 && <span className="text-xs text-muted-foreground">Add at least one more product to compare.</span>}
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-border">
            <table className="w-full table-fixed border-collapse" style={{ minWidth: gridMinWidth }} data-testid="compare-table">
              <colgroup>
                <col style={{ width: 170 }} />
                {Array.from({ length: colCount }).map((_, i) => <col key={i} />)}
              </colgroup>
              <thead>
                <tr className="divide-x divide-border border-b border-border">
                  <th className="sticky left-0 z-10 bg-secondary px-4 py-3 text-left align-bottom text-sm font-bold text-foreground">Product</th>
                  {selected.map((p) => (
                    <th key={p.slug} className="bg-card p-4 text-left align-top font-normal" data-testid={`compare-col-${p.slug}`}>
                      <div className="relative">
                        <button type="button" onClick={() => remove(p.slug)} aria-label={`Remove ${p.name}`} className="absolute right-0 top-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm hover:text-foreground">
                          <X className="h-4 w-4" />
                        </button>
                        <Link href={`/products/${p.slug}`} className="block aspect-square overflow-hidden rounded-lg bg-muted">
                          <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
                        </Link>
                        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-primary">{p.brandName}</p>
                        <Link href={`/products/${p.slug}`} className="mt-0.5 line-clamp-2 text-sm font-bold text-foreground hover:text-primary">{p.name}</Link>
                      </div>
                    </th>
                  ))}
                  {selected.length < COMPARE_MAX && (
                    <th className="bg-card p-4 align-top font-normal">
                      <div className="flex aspect-square flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-border p-3 text-center">
                        <Plus className="h-6 w-6 text-primary" />
                        <span className="text-xs text-muted-foreground">Add a product ({selected.length}/{COMPARE_MAX})<br />using the search above</span>
                      </div>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sectionRow('Overview')}
                {rows.overview.map(renderRow)}
                {rows.specRows.length > 0 && sectionRow('Specifications')}
                {rows.specRows.map(renderRow)}
                {sectionRow('Applications')}
                <tr className="divide-x divide-border">
                  <th scope="row" className="sticky left-0 z-10 bg-secondary px-4 py-3 text-left align-top text-sm font-semibold text-foreground">Used for</th>
                  {selected.map((p) => (
                    <td key={p.slug} className="bg-card px-4 py-3 align-top text-sm text-foreground">
                      {(p.applications || []).length ? (
                        <ul className="list-disc space-y-1 pl-4">{p.applications.map((a, i) => <li key={i}>{a}</li>)}</ul>
                      ) : <span className="text-muted-foreground">—</span>}
                    </td>
                  ))}
                  {selected.length < COMPARE_MAX && <td className="bg-card" />}
                </tr>
                <tr className="divide-x divide-border">
                  <th scope="row" className="sticky left-0 z-10 bg-secondary px-4 py-3 text-left align-top text-sm font-semibold text-foreground">Enquire</th>
                  {selected.map((p) => (
                    <td key={p.slug} className="bg-card px-4 py-4 align-top">
                      <div className="flex flex-col gap-2">
                        <WhatsAppButton href={productEnquiryUrl(p)} size="sm" className="w-full">WhatsApp</WhatsAppButton>
                        <Link href={`/products/${p.slug}`} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border text-sm font-semibold hover:bg-secondary"><Eye className="h-4 w-4" /> Details</Link>
                      </div>
                    </td>
                  ))}
                  {selected.length < COMPARE_MAX && <td className="bg-card" />}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
