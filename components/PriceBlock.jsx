'use client';

import { cn } from '@/lib/utils';
import { formatINR, savingText } from '@/lib/pricing';

// One look for every price on the site (cards, product page, compare, pump results):
//   ₹7,200.00   ~~₹9,000.00~~
//   Save ₹1,800.00 (20.0%)
// `info` comes from priceInfo(). Only ever rendered for approved customers / admins.
export default function PriceBlock({ info, size = 'sm', className, align = 'left' }) {
  const big = size === 'lg';
  return (
    <div className={cn('flex flex-col gap-0.5', align === 'right' && 'items-end text-right', className)} data-testid="price-block">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0">
        <span className={cn('font-extrabold text-foreground', big ? 'text-2xl' : 'text-base')} data-testid="price-value">{formatINR(info.selling)}</span>
        {info.hasSaving && (
          <span className={cn('text-muted-foreground line-through', big ? 'text-base' : 'text-xs')} data-testid="price-mrp">
            <span className="sr-only">MRP </span>{formatINR(info.mrp)}
          </span>
        )}
      </div>
      {info.hasSaving && (
        <span className={cn('font-semibold text-emerald-600 dark:text-emerald-400', big ? 'text-sm' : 'text-xs')} data-testid="price-save">{savingText(info)}</span>
      )}
    </div>
  );
}
