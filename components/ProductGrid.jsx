import ProductCard from './ProductCard';
import EmptyState from './EmptyState';

// Responsive Amazon-like grid: 2 cols mobile, 3 tablet, 4 desktop.
export default function ProductGrid({ products = [], emptyProps }) {
  if (!products || products.length === 0) {
    return <EmptyState {...emptyProps} />;
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4" data-testid="product-grid">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
