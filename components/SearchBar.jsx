'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';

// size="default" -> compact header search; size="lg" -> large home-page hero search
export default function SearchBar({ defaultValue = '', placeholder = 'Search products, brands, SKU, specs...', autoFocus = false, size = 'default' }) {
  const [value, setValue] = useState(defaultValue);
  const router = useRouter();
  const lg = size === 'lg';

  const onSubmit = (e) => {
    e.preventDefault();
    const q = value.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  return (
    <form onSubmit={onSubmit} className="relative w-full" role="search" data-testid={lg ? 'hero-search-form' : 'header-search-form'}>
      <Search className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground ${lg ? 'left-5 h-6 w-6' : 'left-3 h-4 w-4'}`} />
      <input
        type="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label="Search products"
        data-testid={lg ? 'hero-search-input' : 'header-search-input'}
        className={`w-full border border-border bg-background text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/40 ${lg ? 'h-16 rounded-2xl pl-14 pr-36 text-base shadow-xl sm:text-lg' : 'h-11 rounded-lg pl-10 pr-24 text-sm'}`}
      />
      <button
        type="submit"
        data-testid={lg ? 'hero-search-submit' : 'header-search-submit'}
        className={`absolute top-1/2 -translate-y-1/2 bg-primary font-semibold text-primary-foreground transition-colors hover:bg-primary-dark ${lg ? 'right-2 h-12 rounded-xl px-6 text-base' : 'right-1.5 rounded-md px-4 py-1.5 text-sm'}`}
      >
        Search
      </button>
    </form>
  );
}
