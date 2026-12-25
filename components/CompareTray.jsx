'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X, GitCompare } from 'lucide-react';
import { useCompare } from '@/lib/compare';

// Floating bottom bar listing products picked for comparison.
export default function CompareTray() {
  const pathname = usePathname() || '';
  const { items, count, remove, clear, max } = useCompare();
  if (!count || pathname.startsWith('/compare')) return null;

  const href = `/compare?p=${items.map((i) => i.slug).join(',')}`;
  return (
    <div
      data-testid="compare-tray"
      className="fixed bottom-4 left-4 right-24 z-40 mx-auto max-w-4xl rounded-2xl border border-border bg-card/95 p-3 shadow-2xl backdrop-blur"
    >
      <div className="flex items-center gap-3">
        <div className="hidden shrink-0 sm:block">
          <p className="text-sm font-bold text-foreground">Compare</p>
          <p className="text-xs text-muted-foreground">{count} of {max} selected</p>
        </div>
        <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
          {items.map((i) => (
            <div key={i.slug} className="relative flex w-40 shrink-0 items-center gap-2 rounded-lg border border-border bg-background p-1.5 pr-6">
              <img src={i.image} alt={i.name} className="h-9 w-9 shrink-0 rounded object-cover" />
              <span className="line-clamp-2 text-[11px] font-medium leading-tight text-foreground">{i.name}</span>
              <button
                type="button"
                onClick={() => remove(i.slug)}
                aria-label={`Remove ${i.name} from compare`}
                className="absolute right-1 top-1 rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
          <Link
            href={href}
            data-testid="compare-tray-go"
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary-dark ${count < 2 ? 'opacity-90' : ''}`}
          >
            <GitCompare className="h-4 w-4" /> <span className="hidden sm:inline">Compare now</span><span className="sm:hidden">{count}</span>
          </Link>
          <button type="button" onClick={clear} className="text-xs font-semibold text-muted-foreground hover:text-foreground">
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
