'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import SearchBar from './SearchBar';
import CatalogExplorer from './CatalogExplorer';
import EmptyState from './EmptyState';
import { filterProductsByQuery } from '@/lib/data';

// Global search: every word must match name, brand, category, specs,
// applications, tags or SKU. Results are ranked by relevance and can be
// narrowed with the same category / brand / availability filters.
export default function SearchClient({ products = [], categories = [], brands = [] }) {
  const sp = useSearchParams();
  const q = sp.get('q') || '';
  const total = useMemo(() => filterProductsByQuery(products, q, { brands, categories }).length, [products, brands, categories, q]);
  const suggestions = ['Jaquar', 'Berger', 'CPVC pipe', 'water tank', 'ceiling fan', 'wash basin', '1200mm', 'hot water'];

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-foreground sm:text-3xl">Search Products</h1>
      <p className="mt-1 text-sm text-muted-foreground">Search by product name, brand, category, size or any specification.</p>
      <div className="mt-4 max-w-2xl">
        <SearchBar defaultValue={q} autoFocus={!q} suggest={false} />
      </div>

      {!q ? (
        <div className="mt-8">
          <p className="text-sm font-semibold text-foreground">Popular searches</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <Link key={s} href={`/search?q=${encodeURIComponent(s)}`} className="rounded-full border border-border bg-background px-4 py-1.5 text-sm hover:bg-secondary">{s}</Link>
            ))}
          </div>
          <p className="mt-8 text-sm font-semibold text-foreground">Browse categories</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link key={c.id} href={`/categories/${c.slug}`} className="rounded-full border border-border bg-background px-4 py-1.5 text-sm hover:bg-secondary">{c.name}</Link>
            ))}
          </div>
        </div>
      ) : total === 0 ? (
        <div className="mt-6">
          <EmptyState
            title={`No results for “${q}”`}
            description="Try a different keyword, brand, size or SKU — or browse all products."
            actionLabel="Browse all products"
            actionHref="/products"
          />
        </div>
      ) : (
        <div className="mt-6">
          <p className="mb-4 text-sm text-muted-foreground" data-testid="search-summary">
            <span className="font-semibold text-foreground">{total}</span> result{total === 1 ? '' : 's'} for “<span className="font-semibold text-foreground">{q}</span>”
          </p>
          <CatalogExplorer
            key={q}
            products={products}
            categories={categories}
            brands={brands}
            presetQuery={q}
            showSearch={false}
            syncUrl
          />
        </div>
      )}
    </div>
  );
}
