'use client';

import Link from 'next/link';
import { Check, ClipboardList } from 'lucide-react';
import { toast } from 'sonner';
import { useAccount } from './AccountProvider';
import { useCart } from '@/lib/cart';
import { cn } from '@/lib/utils';

// "Add to quotation" — shown ONLY to approved customers and admins.
// Guests and pending accounts never see it (they use WhatsApp enquiry).
export default function AddToQuoteButton({ product, variant = 'compact', className }) {
  const { me } = useAccount();
  const { add, qtyOf } = useCart();
  if (!me?.canSeePrices || !product?.slug) return null;
  const qty = qtyOf(product.slug);

  const onAdd = () => {
    add(product, 1);
    toast.success('Added to quotation', { description: product.name, action: { label: 'View', onClick: () => { window.location.href = '/cart'; } } });
  };

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={onAdd}
        data-testid={`add-to-quote-${product.slug}`}
        className={cn('inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary-dark', className)}
      >
        {qty ? <Check className="h-4 w-4" /> : <ClipboardList className="h-4 w-4" />}
        {qty ? `In quotation (${qty}) · add more` : 'Add to quotation'}
      </button>
    );
  }
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <button
        type="button"
        onClick={onAdd}
        data-testid="add-to-quote-button"
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-bold text-primary-foreground hover:bg-primary-dark"
      >
        {qty ? <Check className="h-4 w-4" /> : <ClipboardList className="h-4 w-4" />}
        {qty ? `In quotation (${qty}) · add one more` : 'Add to quotation'}
      </button>
      {qty > 0 && <Link href="/cart" className="text-center text-sm font-semibold text-primary hover:underline">View my quotation →</Link>}
    </div>
  );
}
