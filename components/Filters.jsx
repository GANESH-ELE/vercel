'use client';

import { AVAILABILITY } from '@/lib/data';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

// Amazon-style sidebar filters. Parent owns the state.
// - Category: "All Categories" + list (counts). onCategory lets the parent
//   navigate (category pages) or filter in place (products / search).
// - Brand: single choice, "All Brands" + brands present in current scope.
function OptionRow({ active, label, count, onClick, testId }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        data-testid={testId}
        aria-pressed={active}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors',
          active ? 'bg-accent font-semibold text-primary' : 'text-foreground hover:bg-secondary'
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className={cn('flex h-4 w-4 shrink-0 items-center justify-center rounded-full border', active ? 'border-primary' : 'border-muted-foreground/40')}>
            {active && <span className="h-2 w-2 rounded-full bg-primary" />}
          </span>
          <span className="truncate">{label}</span>
        </span>
        {typeof count === 'number' && <span className="shrink-0 text-xs text-muted-foreground">{count}</span>}
      </button>
    </li>
  );
}

export default function Filters({
  value, onChange, onCategory,
  categories = [], brands = [],
  categoryCounts = {}, brandCounts = {}, totalInScope, subcategories = [], bodyOptions = [],
  showCategory = true, showBrand = true, showSearch = true,
}) {
  const set = (patch) => onChange({ ...value, ...patch });
  const pickCategory = (slug) => (onCategory ? onCategory(slug) : set({ category: slug }));
  const visibleBrands = brands.filter((b) => (brandCounts[b.slug] || 0) > 0 || value.brand === b.slug);
  const allCatCount = Object.values(categoryCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      {showSearch && (
        <div>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Search in results</h3>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={value.q || ''}
              onChange={(e) => set({ q: e.target.value })}
              placeholder="Name, brand, spec…"
              data-testid="filter-search-input"
              className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/40"
            />
          </div>
        </div>
      )}

      {showCategory && (
        <div data-testid="filter-category">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Category</h3>
          <ul className="space-y-0.5">
            <OptionRow active={!value.category} label="All Categories" count={allCatCount} onClick={() => pickCategory('')} testId="filter-category-all" />
            {categories.map((c) => (
              <OptionRow key={c.slug} active={value.category === c.slug} label={c.name} count={categoryCounts[c.slug] || 0} onClick={() => pickCategory(c.slug)} testId={`filter-category-${c.slug}`} />
            ))}
          </ul>
        </div>
      )}

      {subcategories.length > 0 && (
        <div data-testid="filter-subcategory">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Sub-category</h3>
          <ul className="space-y-0.5">
            <OptionRow active={!value.sub} label="All" count={subcategories.reduce((a, b) => a + b.count, 0)} onClick={() => set({ sub: '' })} testId="filter-sub-all" />
            {subcategories.map((sc) => (
              <OptionRow key={sc.name} active={value.sub === sc.name} label={sc.name} count={sc.count} onClick={() => set({ sub: sc.name })} />
            ))}
          </ul>
        </div>
      )}

      {showBrand && (
        <div data-testid="filter-brand">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Brand</h3>
          <ul className="space-y-0.5">
            <OptionRow active={!value.brand} label="All Brands" count={totalInScope} onClick={() => set({ brand: '' })} testId="filter-brand-all" />
            {visibleBrands.map((b) => (
              <OptionRow key={b.slug} active={value.brand === b.slug} label={b.name} count={brandCounts[b.slug] || 0} onClick={() => set({ brand: b.slug })} testId={`filter-brand-${b.slug}`} />
            ))}
          </ul>
          {visibleBrands.length === 0 && <p className="px-2 text-xs text-muted-foreground">No brands in this selection.</p>}
        </div>
      )}

      {bodyOptions.length > 0 && (
        <div data-testid="filter-body-type">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Body type</h3>
          <ul className="space-y-0.5">
            <OptionRow active={!value.body} label="Any" onClick={() => set({ body: '' })} testId="filter-body-any" />
            {bodyOptions.map((o) => (
              <OptionRow key={o.value} active={value.body === o.value} label={o.label} count={o.count} onClick={() => set({ body: o.value })} testId={`filter-body-${o.value}`} />
            ))}
          </ul>
        </div>
      )}

      <div data-testid="filter-availability">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Availability</h3>
        <ul className="space-y-0.5">
          <OptionRow active={!value.availability} label="Any" onClick={() => set({ availability: '' })} />
          {Object.values(AVAILABILITY).map((a) => (
            <OptionRow key={a} active={value.availability === a} label={a} onClick={() => set({ availability: a })} />
          ))}
        </ul>
      </div>

      <button
        type="button"
        onClick={() => onChange({ ...value, q: '', sub: '', body: '', category: onCategory ? value.category : '', brand: '', availability: '', sort: value.sort || 'featured' })}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
        data-testid="filter-clear"
      >
        <X className="h-4 w-4" /> Clear filters
      </button>
    </div>
  );
}
