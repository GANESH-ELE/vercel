import Breadcrumbs from '@/components/Breadcrumbs';
import CartClient from '@/components/CartClient';

export const metadata = {
  title: 'My Quotation',
  description: 'Your quotation cart for Sri Ganesh Electricals approved customers.',
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <div className="container py-8">
      <Breadcrumbs items={[{ label: 'My Quotation' }]} />
      <h1 className="mb-6 text-2xl font-extrabold text-foreground sm:text-3xl">My Quotation</h1>
      <CartClient />
    </div>
  );
}
