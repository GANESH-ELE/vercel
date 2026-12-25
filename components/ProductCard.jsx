import Link from 'next/link';
import { Eye } from 'lucide-react';
import AvailabilityBadge from './AvailabilityBadge';
import WhatsAppButton from './WhatsAppButton';
import CompareCheckbox from './CompareCheckbox';
import PriceTag from './PriceTag';
import AddToQuoteButton from './AddToQuoteButton';
import { getBrandName, getCategoryName } from '@/lib/data';
import { productEnquiryUrl } from '@/lib/whatsapp';

// Amazon-style product tile: image, brand, name, 2 key specs, availability,
// View + WhatsApp enquiry actions and a "Compare" tick box.
export default function ProductCard({ product }) {
  if (!product) return null;
  const brandName = product.brandName || getBrandName(product.brand);
  const categoryName = product.categoryName || getCategoryName(product.category);
  const keySpecs = (product.specifications || []).slice(0, 2);
  return (
    <div className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:border-primary/40 hover:shadow-lg" data-testid={`product-card-${product.slug}`}>
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-square overflow-hidden bg-muted"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {product.newArrival && (
          <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
            New
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-semibold uppercase tracking-wide text-primary">{brandName}</p>
          <CompareCheckbox product={{ ...product, brandName }} />
        </div>
        <Link href={`/products/${product.slug}`}>
          <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-foreground hover:text-primary">
            {product.name}
          </h3>
        </Link>
        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{categoryName}{product.subcategory ? ` › ${product.subcategory}` : ''}</p>

        {keySpecs.length > 0 && (
          <dl className="mt-2 space-y-0.5 text-xs">
            {keySpecs.map((s, i) => (
              <div key={i} className="flex gap-1">
                <dt className="shrink-0 text-muted-foreground">{s.label}:</dt>
                <dd className="truncate font-medium text-foreground">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-3 flex flex-col items-start gap-2">
          <PriceTag slug={product.slug} />
          <AvailabilityBadge availability={product.availability} />
        </div>

        <div className="mt-auto flex flex-col gap-2 pt-4">
          <Link
            href={`/products/${product.slug}`}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
          >
            <Eye className="h-4 w-4" /> View Product
          </Link>
          <AddToQuoteButton product={{ ...product, brandName }} />
          <WhatsAppButton href={productEnquiryUrl({ ...product, brandName })} size="default">
            Enquire on WhatsApp
          </WhatsAppButton>
        </div>
      </div>
    </div>
  );
}
