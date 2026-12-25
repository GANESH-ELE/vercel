import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Phone, FileText, Tag, Barcode, CheckCircle2, Wrench, ArrowRight } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import ProductGallery from '@/components/ProductGallery';
import WhatsAppButton from '@/components/WhatsAppButton';
import AvailabilityBadge from '@/components/AvailabilityBadge';
import ProductCarousel from '@/components/ProductCarousel';
import CompareCheckbox from '@/components/CompareCheckbox';
import PriceTag from '@/components/PriceTag';
import AddToQuoteButton from '@/components/AddToQuoteButton';
import config from '@/lib/config';
import { productEnquiryUrl } from '@/lib/whatsapp';
import {
  getProductBySlug, getAllProducts, getBrandBySlug, getCategoryBySlug,
  getProductsByCategory, getSameBrandProducts, getAlternativeProducts,
} from '@/lib/catalog';

// Re-fetch content from Sanity at most once a minute (ISR on Vercel).
export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getAllProducts()).map((p) => ({ slug: p.slug }));
}

async function names(product) {
  const [b, c] = await Promise.all([getBrandBySlug(product.brand), getCategoryBySlug(product.category)]);
  return {
    brandName: product.brandName || b?.name || product.brand,
    categoryName: product.categoryName || c?.name || product.category,
  };
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: 'Product not found' };
  const { brandName } = await names(product);
  return {
    title: `${product.name} — ${brandName}`,
    description: product.shortDescription,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: { title: product.name, description: product.shortDescription, images: product.image ? [{ url: product.image, alt: product.name }] : undefined },
    twitter: { card: 'summary_large_image', title: product.name, description: product.shortDescription },
  };
}

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const phoneHref = `tel:${config.phone.replace(/\s/g, '')}`;
  const [{ brandName, categoryName }, brand, inCategory, allProducts, alternatives, sameBrand] = await Promise.all([
    names(product),
    getBrandBySlug(product.brand),
    getProductsByCategory(product.category),
    getAllProducts(),
    getAlternativeProducts(product, 8),
    getSameBrandProducts(product, 8),
  ]);
  const similar = inCategory.filter((p) => p.id !== product.id).slice(0, 8);
  const together = (product.relatedProductIds || []).map((id) => allProducts.find((p) => p.id === id)).filter(Boolean);
  const brandCount = allProducts.filter((p) => p.brand === product.brand).length;
  const getBrandName = () => brandName;
  const getCategoryName = () => categoryName;
  const waProduct = { ...product, brandName, categoryName };
  const specs = product.specifications || [];
  const applications = product.applications || [];

  const keyFeatures = [
    `Genuine ${brandName} product`,
    product.shortDescription,
    ...specs.slice(0, 3).map((s) => `${s.label}: ${s.value}`),
    'Contact us for the best price and availability',
  ].filter(Boolean);

  const additional = [
    { label: 'Brand', value: brandName, href: `/brands/${product.brand}` },
    { label: 'Category', value: categoryName, href: `/categories/${product.category}` },
    { label: 'Sub-category', value: product.subcategory },
    { label: 'SKU', value: product.sku },
    { label: 'Product Code', value: product.productCode },
    { label: 'Availability', value: product.availability },
  ].filter((r) => r.value);

  const sectionNav = [
    { id: 'about', label: 'About this item' },
    { id: 'specifications', label: 'Specifications' },
    applications.length ? { id: 'applications', label: 'Applications' } : null,
    { id: 'brand', label: 'Brand' },
  ].filter(Boolean);

  const siteBase = process.env.NEXT_PUBLIC_BASE_URL || '';
  // Product structured data. Deliberately NO price/offers: prices are private.
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.shortDescription || product.description,
    image: (product.gallery?.length ? product.gallery : [product.image]).filter(Boolean),
    sku: product.sku || product.product_id || undefined,
    brand: { '@type': 'Brand', name: brandName },
    category: categoryName,
    url: `${siteBase}/products/${product.slug}`,
    additionalProperty: specs.slice(0, 12).map((s) => ({ '@type': 'PropertyValue', name: s.label, value: s.value })),
  };
  const crumbsJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Products', item: `${siteBase}/products` },
      { '@type': 'ListItem', position: 2, name: categoryName, item: `${siteBase}/categories/${product.category}` },
      { '@type': 'ListItem', position: 3, name: product.name, item: `${siteBase}/products/${product.slug}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([productJsonLd, crumbsJsonLd]).replace(/</g, '\\u003c') }} />
      <div className="container py-8">
        <Breadcrumbs items={[
          { label: 'Products', href: '/products' },
          { label: getCategoryName(product.category), href: `/categories/${product.category}` },
          { label: product.name },
        ]} />

        <div className="grid gap-8 lg:grid-cols-2">
          <ProductGallery images={product.gallery} alt={product.name} />

          <div>
            <Link href={`/brands/${product.brand}`} className="text-sm font-semibold uppercase tracking-wide text-primary hover:underline" data-testid="product-brand-link">
              {getBrandName(product.brand)}
            </Link>
            <h1 className="mt-1 text-2xl font-extrabold text-foreground sm:text-3xl" data-testid="product-title">{product.name}</h1>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <AvailabilityBadge availability={product.availability} />
              <Link href={`/categories/${product.category}`} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-foreground hover:text-primary">{categoryName}</Link>
              {product.productCode && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Barcode className="h-3.5 w-3.5" /> Code: {product.productCode}</span>}
              {product.sku && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Tag className="h-3.5 w-3.5" /> SKU: {product.sku}</span>}
            </div>

            {product.shortDescription && <p className="mt-4 text-base text-foreground">{product.shortDescription}</p>}

            {/* Quick spec summary (Amazon-style) */}
            {specs.length > 0 && (
              <table className="mt-4 w-full text-sm">
                <tbody>
                  {specs.slice(0, 4).map((s, i) => (
                    <tr key={i}>
                      <th scope="row" className="w-2/5 py-1 pr-3 text-left font-semibold text-foreground">{s.label}</th>
                      <td className="py-1 text-muted-foreground">{s.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Price policy */}
            <div className="mt-5 rounded-lg border border-dashed border-primary/40 bg-secondary p-4" data-testid="product-price-box">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Price</p>
              <div className="mt-1"><PriceTag slug={product.slug} size="lg" /></div>
              <p className="mt-1 text-xs text-muted-foreground">Approved customers see prices. Others can message us on WhatsApp ({config.whatsappDisplay}) or call for the best price.</p>
            </div>

            {/* Actions */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <AddToQuoteButton product={waProduct} variant="full" className="sm:col-span-2" />
              <WhatsAppButton href={productEnquiryUrl(waProduct)} size="lg" className="w-full sm:col-span-2" >Enquire on WhatsApp</WhatsAppButton>
              <a href={phoneHref} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-bold text-primary-foreground hover:bg-primary-dark">
                <Phone className="h-4 w-4" /> Call Us
              </a>
              <Link href={`/request-quote?product=${product.slug}`} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-border px-6 text-sm font-bold text-foreground hover:bg-secondary">
                <FileText className="h-4 w-4" /> Request a Quote
              </Link>
              <CompareCheckbox product={waProduct} variant="button" className="sm:col-span-2" />
            </div>
          </div>
        </div>

        {/* In-page section nav */}
        <nav className="no-scrollbar mt-10 flex gap-2 overflow-x-auto border-b border-border" aria-label="Product sections">
          {sectionNav.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="shrink-0 border-b-2 border-transparent px-3 py-2.5 text-sm font-semibold text-muted-foreground hover:border-primary hover:text-primary">
              {s.label}
            </a>
          ))}
        </nav>

        {/* About this item */}
        <section id="about" className="scroll-mt-44 pt-8" data-testid="product-about">
          <h2 className="text-xl font-bold text-foreground">About this item</h2>
          <ul className="mt-4 space-y-2">
            {keyFeatures.map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {f}
              </li>
            ))}
          </ul>
          {product.description && (
            <div className="mt-5 space-y-3 text-sm leading-relaxed text-muted-foreground">
              {String(product.description).split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
            </div>
          )}
        </section>

        {/* Specifications */}
        <section id="specifications" className="scroll-mt-44 pt-10" data-testid="product-specifications">
          <h2 className="text-xl font-bold text-foreground">Product Specifications</h2>
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">Technical Details</h3>
              {specs.length > 0 ? (
                <div className="overflow-hidden rounded-xl border border-border">
                  <table className="w-full text-sm" data-testid="spec-table">
                    <tbody className="divide-y divide-border">
                      {specs.map((s, i) => (
                        <tr key={i}>
                          <th scope="row" className="w-2/5 bg-secondary px-4 py-3 text-left align-top font-semibold text-foreground">{s.label}</th>
                          <td className="bg-card px-4 py-3 text-foreground">{s.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">Specifications available on request.</p>
              )}
            </div>
            <div>
              <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">Additional Information</h3>
              <div className="overflow-hidden rounded-xl border border-border">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-border">
                    {additional.map((r) => (
                      <tr key={r.label}>
                        <th scope="row" className="w-2/5 bg-secondary px-4 py-3 text-left align-top font-semibold text-foreground">{r.label}</th>
                        <td className="bg-card px-4 py-3 text-foreground">
                          {r.href ? <Link href={r.href} className="text-primary hover:underline">{r.value}</Link> : r.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Applications */}
        {applications.length > 0 && (
          <section id="applications" className="scroll-mt-44 pt-10" data-testid="product-applications">
            <h2 className="text-xl font-bold text-foreground">Applications</h2>
            <p className="mt-1 text-sm text-muted-foreground">Where this product is commonly used</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {applications.map((a, i) => (
                <li key={i} className="flex items-start gap-3 rounded-xl border border-border bg-secondary p-4 text-sm font-medium text-foreground">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-primary"><Wrench className="h-4 w-4" /></span>
                  <span className="pt-1">{a}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Brand */}
        <section id="brand" className="scroll-mt-44 pt-10" data-testid="product-brand">
          <h2 className="text-xl font-bold text-foreground">About the Brand</h2>
          <div className="mt-4 flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-accent text-xl font-extrabold text-primary">
              {String(brandName).slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-foreground">{brandName}</h3>
              {brand?.description && <p className="mt-1 text-sm text-muted-foreground">{brand.description}</p>}
              <p className="mt-1 text-xs text-muted-foreground">{brandCount} product{brandCount === 1 ? '' : 's'} in our catalogue</p>
            </div>
            <Link href={`/brands/${product.brand}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-primary px-5 text-sm font-bold text-primary hover:bg-primary hover:text-primary-foreground">
              View all {brandName} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>

      {together.length > 0 && (
        <div className="bg-secondary">
          <ProductCarousel title="Frequently Used Together" subtitle="Complete your setup" products={together} />
        </div>
      )}
      {similar.length > 0 && (
        <ProductCarousel title="Similar Products" subtitle="More in this category" products={similar} viewAllHref={`/categories/${product.category}`} />
      )}
      {alternatives.length > 0 && (
        <div className="bg-secondary">
          <ProductCarousel title="Alternative Products" subtitle="Other options to consider" products={alternatives} />
        </div>
      )}
      {sameBrand.length > 0 && (
        <ProductCarousel title={`More from ${getBrandName(product.brand)}`} products={sameBrand} viewAllHref={`/brands/${product.brand}`} />
      )}
    </>
  );
}
