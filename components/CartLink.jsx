'use client';

import Link from 'next/link';
import { ClipboardList } from 'lucide-react';
import { useAccount } from './AccountProvider';
import { useCart } from '@/lib/cart';

// Header shortcut to the quotation cart — visible only to approved customers / admins.
export default function CartLink() {
  const { me } = useAccount();
  const { count } = useCart();
  if (!me?.canSeePrices) return null;
  return (
    <Link href="/cart" aria-label={`My quotation, ${count} item${count === 1 ? '' : 's'}`} data-testid="header-cart"
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border text-foreground hover:bg-secondary">
      <ClipboardList className="h-5 w-5" />
      {count > 0 && <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground" data-testid="cart-count-badge">{count}</span>}
    </Link>
  );
}
