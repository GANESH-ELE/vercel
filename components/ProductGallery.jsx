'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

// Product image gallery: main image with prev/next arrows and counter,
// thumbnail strip, and a full-screen viewer.
export default function ProductGallery({ images = [], alt = 'Product image' }) {
  const list = images && images.length ? images : [];
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  if (!list.length) return null;

  const prev = () => setActive((i) => (i - 1 + list.length) % list.length);
  const next = () => setActive((i) => (i + 1) % list.length);
  const arrowCls = 'absolute top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background/90 text-foreground shadow-md transition hover:bg-background';

  return (
    <div data-testid="product-gallery">
      <div className="group relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-muted">
        <button type="button" onClick={() => setOpen(true)} className="block h-full w-full cursor-zoom-in" aria-label="View full size">
          <img src={list[active]} alt={alt} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        </button>
        <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold text-foreground shadow">
          <Expand className="h-3.5 w-3.5" /> {active + 1} / {list.length}
        </span>
        {list.length > 1 && (
          <>
            <button type="button" onClick={prev} aria-label="Previous image" className={cn(arrowCls, 'left-3')} data-testid="gallery-prev"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" onClick={next} aria-label="Next image" className={cn(arrowCls, 'right-3')} data-testid="gallery-next"><ChevronRight className="h-5 w-5" /></button>
          </>
        )}
      </div>
      {list.length > 1 && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {list.map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              aria-label={`View image ${i + 1}`}
              className={cn(
                'h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-muted transition sm:h-20 sm:w-20',
                i === active ? 'border-primary' : 'border-border hover:border-primary/40'
              )}
            >
              <img src={img} alt={`${alt} thumbnail ${i + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl border-border bg-background p-2 sm:p-4 [&>button]:hidden">
          <DialogTitle className="sr-only">{alt}</DialogTitle>
          <div className="relative">
            <img src={list[active]} alt={alt} className="max-h-[80vh] w-full rounded-lg object-contain" />
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-background/90 text-foreground shadow"><X className="h-5 w-5" /></button>
            {list.length > 1 && (
              <>
                <button type="button" onClick={prev} aria-label="Previous image" className={cn(arrowCls, 'left-2')}><ChevronLeft className="h-5 w-5" /></button>
                <button type="button" onClick={next} aria-label="Next image" className={cn(arrowCls, 'right-2')}><ChevronRight className="h-5 w-5" /></button>
              </>
            )}
          </div>
          <p className="text-center text-xs text-muted-foreground">{active + 1} / {list.length}</p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
