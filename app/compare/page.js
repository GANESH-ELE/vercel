import { Suspense } from 'react';
import Breadcrumbs from '@/components/Breadcrumbs';
import CompareClient from '@/components/CompareClient';
import { getAllProducts, getAllBrands, getAllCategories } from '@/lib/catalog';

export const metadata = {
  title: 'Compare Products',
  description: 'Compare up to 4 products side by side — specifications, applications, brand and availability. Enquire on WhatsApp for prices.',
};

export default async function ComparePage() {
  const [products, brands, categories] = await Promise.all([getAllProducts(), getAllBrands(), getAllCategories()]);
  // Resolve display names once on the server so the client table is simple.
  const list = products.map((p) => ({
    ...p,
    brandName: p.brandName || brands.find((b) => b.slug === p.brand)?.name || p.brand,
    categoryName: p.categoryName || categories.find((c) => c.slug === p.category)?.name || p.category,
  }));
  return (
    <div className="container py-8">
      <Breadcrumbs items={[{ label: 'Compare' }]} />
      <Suspense fallback={<div className="py-20 text-center text-muted-foreground">Loading compare…</div>}>
        <CompareClient products={list} categories={categories} brands={brands} />
      </Suspense>
    </div>
  );
}
