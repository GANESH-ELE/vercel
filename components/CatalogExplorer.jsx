'use client';

import { useMemo, useState, useCallback } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { SlidersHorizontal, X } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import Filters from './Filters';
import ProductGrid from './ProductGrid';
import { filterProductsByQuery, tokenizeQuery } from '@/lib/data';
import { normBody, BODY_LABEL } from '@/lib/pumps';

function sortProducts(list, sort, hasQuery) {
  const arr = [...list];
  switch (sort) {
    case 'name': return arr.sort((a, b) => a.name.localeCompare(b.name));
    case 'newest': return arr.sort((a, b) => Number(b.newArrival) - Number(a.newArrival) || a.name.localeCompare(b.name));
    case 'popular': return arr.sort((a, b) => Number(b.popular) - Number(a.popular) || a.name.localeCompare(b.name));
    case 'relevance': return arr; // already ranked by search
    case 'featured':
    default: return hasQuery ? arr : arr.sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name));
  }
}

const countBy = (list, key) => list.reduce((acc, p) => { acc[p[key]] = (acc[p[key]] || 0) + 1; return acc; }, {});

/**
 * Product listing with Amazon-style sidebar filters.
 * - lockedCategory: set on /categories/[slug]; picking another category
 *   navigates to that category page ("All" -> /products), keeping the brand.
 * - syncUrl: mirrors filter state to the query string (shareable links).
 * - showSearch=false + presetQuery: used by /search (query comes from URL).
 */
export default function CatalogExplorer({
  products = [], categories = [], brands = [],
  showCategory = true, showBrand = true, showSearch = true, syncUrl = false,
  lockedCategory = '', presetQuery = '',
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const [value, setValue] = useState({
    q: showSearch ? (sp.get('q') || '') : '',
    category: lockedCategory || (showCategory ? (sp.get('category') || '') : ''),
    brand: showBrand ? (sp.get('brand') || '') : '',
    sub: sp.get('sub') || '',
    body: ['SS', 'CI'].includes(sp.get('body')) ? sp.get('body') : '',
    availability: sp.get('availability') || '',
    sort: sp.get('sort') || (presetQuery ? 'relevance' : 'featured'),
  });

  const onChange = useCallback((next) => {
    const merged = lockedCategory ? { ...next, category: lockedCategory } : next;
    setValue(merged);
    if (syncUrl) {
      const params = new URLSearchParams();
      if (presetQuery) params.set('q', presetQuery);
      else if (merged.q) params.set('q', merged.q);
      if (merged.category && !lockedCategory) params.set('category', merged.category);
      if (merged.brand) params.set('brand', merged.brand);
      if (merged.sub) params.set('sub', merged.sub);
      if (merged.body) params.set('body', merged.body);
      if (merged.availability) params.set('availability', merged.availability);
      if (merged.sort && merged.sort !== 'featured' && merged.sort !== 'relevance') params.set('sort', merged.sort);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }, [syncUrl, router, pathname, lockedCategory, presetQuery]);

  const onCategory = useCallback((slug) => {
    const params = new URLSearchParams();
    if (value.brand) params.set('brand', value.brand);
    const qs = params.toString();
    if (!slug) router.push(qs ? `/products?${qs}` : '/products');
    else if (slug !== lockedCategory) router.push(`/categories/${slug}${qs ? `?${qs}` : ''}`);
  }, [router, value.brand, lockedCategory]);

  // Base scope = search query + availability (used for facet counts)
  const baseScope = useMemo(() => {
    const q = presetQuery || value.q;
    const list = tokenizeQuery(q).length ? filterProductsByQuery(products, q, { brands, categories }) : products;
    return value.availability ? list.filter((p) => p.availability === value.availability) : list;
  }, [products, brands, categories, value.q, value.availability, presetQuery]);

  const categoryScope = useMemo(
    () => (value.brand ? baseScope.filter((p) => p.brand === value.brand) : baseScope),
    [baseScope, value.brand]
  );
  const catOnly = useMemo(
    () => (value.category ? baseScope.filter((p) => p.category === value.category) : baseScope),
    [baseScope, value.category]
  );
  // Sub-categories (Sheet "category" column) inside the chosen main category
  const subcategories = useMemo(() => {
    if (!value.category) return [];
    const m = new Map();
    catOnly.forEach((p) => { if (p.subcategory) m.set(p.subcategory, (m.get(p.subcategory) || 0) + 1); });
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, count]) => ({ name, count }));
  }, [catOnly, value.category]);
  const brandScope = useMemo(
    () => (value.sub ? catOnly.filter((p) => p.subcategory === value.sub) : catOnly),
    [catOnly, value.sub]
  );
  const categoryCounts = useMemo(() => countBy(categoryScope, 'category'), [categoryScope]);
  const brandCounts = useMemo(() => countBy(brandScope, 'brand'), [brandScope]);

  // Pump body type (SS / CI): only offered when pumps with a body type are in view.
  const bodyOptions = useMemo(() => {
    const counts = {};
    brandScope.forEach((p) => { const b = normBody(p.pump?.body_type); if (b === 'SS' || b === 'CI') counts[b] = (counts[b] || 0) + 1; });
    return ['SS', 'CI'].filter((b) => counts[b]).map((b) => ({ value: b, label: BODY_LABEL[b], count: counts[b] }));
  }, [brandScope]);

  const filtered = useMemo(() => {
    const list = brandScope.filter((p) => (!value.brand || p.brand === value.brand) && (!value.body || normBody(p.pump?.body_type) === value.body));
    return sortProducts(list, value.sort, !!tokenizeQuery(presetQuery || value.q).length);
  }, [brandScope, value.brand, value.body, value.sort, value.q, presetQuery]);

  const nameOf = (arr, slug) => arr.find((x) => x.slug === slug)?.name || slug;
  const chips = [
    !lockedCategory && value.category && { key: 'category', label: nameOf(categories, value.category) },
    value.sub && { key: 'sub', label: value.sub },
    value.body && { key: 'body', label: BODY_LABEL[value.body] },
    value.brand && { key: 'brand', label: nameOf(brands, value.brand) },
    value.availability && { key: 'availability', label: value.availability },
    showSearch && value.q && { key: 'q', label: `“${value.q}”` },
  ].filter(Boolean);

  const filterEl = (
    <Filters
      value={value}
      onChange={onChange}
      onCategory={lockedCategory ? onCategory : undefined}
      categories={categories}
      brands={brands}
      categoryCounts={categoryCounts}
      subcategories={subcategories}
      bodyOptions={bodyOptions}
      brandCounts={brandCounts}
      totalInScope={brandScope.length}
      showCategory={showCategory}
      showBrand={showBrand}
      showSearch={showSearch}
    />
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[250px_1fr]" data-testid="catalog-explorer">
      <aside className="hidden lg:block">
        <div className="sticky top-40 max-h-[calc(100vh-11rem)] overflow-y-auto rounded-xl border border-border bg-card p-4">
          {filterEl}
        </div>
      </aside>

      <div className="min-w-0">
        {/* Toolbar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary px-4 py-2.5">
          <p className="text-sm text-muted-foreground" data-testid="results-count">
            <span className="font-semibold text-foreground">{filtered.length}</span> product{filtered.length === 1 ? '' : 's'}
          </p>
          <div className="flex items-center gap-2">
            <label className="hidden text-xs font-semibold text-muted-foreground sm:block" htmlFor="sort-select">Sort by</label>
            <select
              id="sort-select"
              data-testid="sort-select"
              value={value.sort}
              onChange={(e) => onChange({ ...value, sort: e.target.value })}
              className="h-9 rounded-lg border border-border bg-background px-2 text-sm outline-none focus:border-primary"
            >
              {(presetQuery || value.q) && <option value="relevance">Relevance</option>}
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="popular">Popularity</option>
              <option value="name">Name (A–Z)</option>
            </select>
            <div className="lg:hidden">
              <Sheet>
                <SheetTrigger asChild>
                  <button className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm font-semibold hover:bg-card" data-testid="mobile-filters-button">
                    <SlidersHorizontal className="h-4 w-4" /> Filters
                  </button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80 overflow-y-auto">
                  <SheetHeader><SheetTitle>Filters</SheetTitle></SheetHeader>
                  <div className="mt-5">{filterEl}</div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>

        {chips.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {chips.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => onChange({ ...value, [c.key]: '' })}
                className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-accent px-3 py-1 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
              >
                {c.label} <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        )}

        <ProductGrid
          products={filtered}
          emptyProps={{ title: 'No matching products', description: 'Try "All Brands", clear filters or search a different term.', actionLabel: 'Browse all products', actionHref: '/products' }}
        />
      </div>
    </div>
  );
}
