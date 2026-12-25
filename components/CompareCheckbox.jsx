'use client';

import { Check, GitCompare } from 'lucide-react';
import { toast } from 'sonner';
import { useCompare, COMPARE_MAX } from '@/lib/compare';
import { cn } from '@/lib/utils';

// "Compare" tick box used on product cards (variant="inline") and the
// product detail page (variant="button").
export default function CompareCheckbox({ product, variant = 'inline', className }) {
  const { has, toggle } = useCompare();
  if (!product?.slug) return null;
  const checked = has(product.slug);

  const onToggle = () => {
    const res = toggle(product);
    if (res === 'full') {
      toast.error(`You can compare up to ${COMPARE_MAX} products`, { description: 'Remove one from the compare bar to add another.' });
    } else if (res === 'added') {
      toast.success('Added to compare', { description: product.name });
    }
  };

  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={checked}
        data-testid="compare-toggle-button"
        className={cn(
          'inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border px-6 text-sm font-bold transition-colors',
          checked ? 'border-primary bg-accent text-primary' : 'border-border text-foreground hover:bg-secondary',
          className
        )}
      >
        {checked ? <Check className="h-4 w-4" /> : <GitCompare className="h-4 w-4" />}
        {checked ? 'Added to Compare' : 'Add to Compare'}
      </button>
    );
  }

  return (
    <label
      className={cn('inline-flex cursor-pointer select-none items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground', className)}
      data-testid={`compare-checkbox-${product.slug}`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="h-4 w-4 cursor-pointer rounded border-border accent-[hsl(var(--primary))]"
      />
      Compare
    </label>
  );
}
