'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Loader2, Tag, LayoutGrid, ArrowRight } from 'lucide-react';

// size="default" -> compact header search; size="lg" -> large home-page hero search
// Shows live suggestions (products, categories, brands) from /api/search as you type.
export default function SearchBar({ defaultValue = '', placeholder = 'Search products, brands, categories, specs...', autoFocus = false, size = 'default', suggest = true }) {
  const [value, setValue] = useState(defaultValue);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const router = useRouter();
  const wrapRef = useRef(null);
  const lg = size === 'lg';

  useEffect(() => { setValue(defaultValue); }, [defaultValue]);

  // Debounced suggestion fetch
  useEffect(() => {
    if (!suggest) return undefined;
    const q = value.trim();
    if (q.length < 2) { setData(null); return undefined; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=6`, { signal: ctrl.signal });
        const json = await res.json();
        setData(json);
        setActive(-1);
      } catch (e) {
        if (e?.name !== 'AbortError') setData(null);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [value, suggest]);

  // Close on outside click
  useEffect(() => {
    const onDoc = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const products = data?.products || [];
  const go = (href) => { setOpen(false); router.push(href); };

  const onSubmit = (e) => {
    e.preventDefault();
    if (active >= 0 && products[active]) return go(`/products/${products[active].slug}`);
    const q = value.trim();
    go(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const onKeyDown = (e) => {
    if (!open || !products.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, products.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
    else if (e.key === 'Escape') { setOpen(false); }
  };

  const showDrop = suggest && open && value.trim().length >= 2 && data;
  const hasAny = products.length || data?.categories?.length || data?.brands?.length;

  return (
    <div ref={wrapRef} className="relative w-full">
      <form onSubmit={onSubmit} className="relative w-full" role="search" data-testid={lg ? 'hero-search-form' : 'header-search-form'}>
        <Search className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground ${lg ? 'left-5 h-6 w-6' : 'left-3 h-4 w-4'}`} />
        <input
          type="search"
          value={value}
          autoFocus={autoFocus}
          autoComplete="off"
          onChange={(e) => { setValue(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          aria-label="Search products"
          aria-expanded={!!showDrop}
          data-testid={lg ? 'hero-search-input' : 'header-search-input'}
          className={`w-full border border-border bg-background text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/40 ${lg ? 'h-16 rounded-2xl pl-14 pr-36 text-base shadow-xl sm:text-lg' : 'h-11 rounded-lg pl-10 pr-24 text-sm'}`}
        />
        {loading && <Loader2 className={`absolute top-1/2 -translate-y-1/2 animate-spin text-muted-foreground ${lg ? 'right-36 h-5 w-5' : 'right-24 h-4 w-4'}`} />}
        <button
          type="submit"
          data-testid={lg ? 'hero-search-submit' : 'header-search-submit'}
          className={`absolute top-1/2 -translate-y-1/2 bg-primary font-semibold text-primary-foreground transition-colors hover:bg-primary-dark ${lg ? 'right-2 h-12 rounded-xl px-6 text-base' : 'right-1.5 rounded-md px-4 py-1.5 text-sm'}`}
        >
          Search
        </button>
      </form>

      {showDrop && (
        <div
          data-testid="search-suggestions"
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-border bg-popover text-left text-popover-foreground shadow-2xl"
        >
          {!hasAny ? (
            <p className="px-4 py-5 text-sm text-muted-foreground">No matches for “{value.trim()}”. Try a brand, size or category.</p>
          ) : (
            <>
              {(data.categories?.length > 0 || data.brands?.length > 0) && (
                <div className="flex flex-wrap gap-2 border-b border-border px-4 py-3">
                  {data.categories.map((c) => (
                    <button key={c.id} type="button" onClick={() => go(`/categories/${c.slug}`)} className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-foreground hover:bg-accent hover:text-primary">
                      <LayoutGrid className="h-3 w-3" /> {c.name}
                    </button>
                  ))}
                  {data.brands.map((b) => (
                    <button key={b.id} type="button" onClick={() => go(`/brands/${b.slug}`)} className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-foreground hover:bg-accent hover:text-primary">
                      <Tag className="h-3 w-3" /> {b.name}
                    </button>
                  ))}
                </div>
              )}
              <ul className="max-h-80 overflow-y-auto py-1">
                {products.map((p, i) => (
                  <li key={p.id}>
                    <Link
                      href={`/products/${p.slug}`}
                      onClick={() => setOpen(false)}
                      onMouseEnter={() => setActive(i)}
                      className={`flex items-center gap-3 px-4 py-2 ${i === active ? 'bg-secondary' : 'hover:bg-secondary'}`}
                    >
                      <img src={p.image} alt={p.name} className="h-10 w-10 shrink-0 rounded-md object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">{p.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">{p.brandName} · {p.categoryName}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {data.total > 0 && (
                <button type="button" onClick={onSubmit} className="flex w-full items-center justify-between border-t border-border px-4 py-3 text-sm font-semibold text-primary hover:bg-secondary">
                  See all {data.total} result{data.total === 1 ? '' : 's'} for “{value.trim()}” <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
