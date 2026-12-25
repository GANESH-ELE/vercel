import Breadcrumbs from '@/components/Breadcrumbs';
import PumpSelector from '@/components/PumpSelector';
import { getAllProducts, getAllBrands } from '@/lib/catalog';
import { toPumps } from '@/lib/pumps';
import config from '@/lib/config';

export const revalidate = 60;

export const metadata = {
  title: 'Pump Selector — find the right water pump',
  description: `Choose a water pump by phase, submersible or monoblock, HP, head, pipe sizes and brand. Print or download a comparison PDF. ${config.businessName}, Brahmavara.`,
  alternates: { canonical: '/pump-selector' },
  openGraph: { title: 'Pump Selector', description: 'Filter domestic water pumps by phase, type, HP, head, pipe size and brand.', type: 'website' },
};

export default async function PumpSelectorPage() {
  const [products, brands] = await Promise.all([getAllProducts(), getAllBrands()]);
  // Only pump fields and text go to the browser — prices are never included.
  const pumps = toPumps(products.map((p) => ({ ...p, brandName: p.brandName || brands.find((b) => b.slug === p.brand)?.name || p.brand })));
  return (
    <div className="container py-8">
      <Breadcrumbs items={[{ label: 'Pump Selector' }]} />
      <h1 className="text-2xl font-extrabold text-foreground sm:text-3xl">Pump Selector</h1>
      <p className="mb-6 mt-1 max-w-2xl text-sm text-muted-foreground">Pick what you need and leave the rest on ANY. Tick the pumps you like, then download or print a comparison sheet.</p>
      <PumpSelector pumps={pumps} />
    </div>
  );
}
