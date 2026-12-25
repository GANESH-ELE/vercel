'use client';

import Link from 'next/link';
import { Lock, Clock } from 'lucide-react';
import { useAccount } from './AccountProvider';
import { cn } from '@/lib/utils';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

// Shows the price only to approved customers / admins. Everyone else sees
// a sign-in or "awaiting approval" hint. The price itself comes from the
// authenticated /api/prices route, never from the page HTML.
export default function PriceTag({ slug, size = 'sm', className }) {
  const { authEnabled, loaded, signedIn, me, prices } = useAccount();
  const big = size === 'lg';
  const base = cn('inline-flex items-center gap-1.5', big ? 'text-sm' : 'text-xs', className);

  if (!authEnabled) return <span className={cn(base, 'text-muted-foreground')}>Price on request</span>;
  if (!loaded) return <span className={cn('inline-block animate-pulse rounded bg-muted', big ? 'h-8 w-32' : 'h-4 w-20', className)} aria-label="Loading price" />;

  if (!signedIn) {
    return (
      <Link href="/sign-in" className={cn(base, 'font-semibold text-primary hover:underline')} data-testid="price-signin">
        <Lock className="h-3.5 w-3.5" /> Sign in to see price
      </Link>
    );
  }
  if (!me?.canSeePrices) {
    return (
      <span className={cn(base, 'text-muted-foreground')} data-testid="price-pending" title="Our team approves new accounts">
        <Clock className="h-3.5 w-3.5" /> Price shown after approval
      </span>
    );
  }
  const p = prices?.[slug];
  if (p?.price != null) {
    return <span className={cn('font-extrabold text-foreground', big ? 'text-2xl' : 'text-base', className)} data-testid="price-value">{inr.format(p.price)}</span>;
  }
  return <span className={cn(base, 'font-semibold text-foreground')} data-testid="price-text">{p?.text || 'Price on request'}</span>;
}
