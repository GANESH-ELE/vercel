// =============================================================
// CATALOG DATA ACCESS (server-side, async)
// -------------------------------------------------------------
// Single entry point used by all pages. Reads from Sanity when
// NEXT_PUBLIC_SANITY_PROJECT_ID is configured, otherwise falls
// back to the local demo catalog in lib/data.js. The returned
// shapes are identical in both modes (see lib/types.js).
// =============================================================

import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { client, isSanityConfigured } from '@/cms/lib/client';
import {
  CATALOG_TAG, isCatalogSheetConfigured, readSyncedProducts, syncCatalogFromSheet, tabCategories,
} from './sheet-catalog';
import { ALL_PRODUCTS_QUERY, ALL_CATEGORIES_QUERY, ALL_BRANDS_QUERY } from '@/cms/lib/queries';
import * as mock from './data';

// How often (seconds) Vercel re-fetches content from Sanity.
export const CATALOG_REVALIDATE_SECONDS = 60;

const PLACEHOLDER_IMAGE = mock.categories[0]?.image || '';
const NO_PHOTO_IMAGE = '/photo-coming-soon.svg';

function cdn(url, w = 940) {
  if (!url) return '';
  return url.includes('cdn.sanity.io') ? `${url}?w=${w}&auto=format&fit=max` : url;
}

function normalizeProduct(p) {
  const image = cdn(p.image) || PLACEHOLDER_IMAGE;
  const gallery = [image, ...((p.gallery || []).filter(Boolean).map((g) => cdn(g)))].filter((v, i, a) => v && a.indexOf(v) === i);
  return {
    id: p.id,
    name: p.name || 'Untitled product',
    slug: p.slug,
    brand: p.brand || '',
    brandName: p.brandName || '',
    category: p.category || '',
    categoryName: p.categoryName || '',
    shortDescription: p.shortDescription || '',
    description: p.description || '',
    image,
    gallery,
    availability: p.availability || mock.AVAILABILITY.AVAILABLE,
    featured: !!p.featured,
    newArrival: !!p.newArrival,
    popular: !!p.popular,
    specifications: (p.specifications || []).filter((s) => s && s.label),
    // Sanity "applications" field; falls back to the demo list for the same slug.
    applications: (p.applications || []).filter(Boolean).length
      ? p.applications.filter(Boolean)
      : (mock.APPLICATIONS[p.slug] || []),
    relatedProductIds: (p.relatedProductIds || []).filter(Boolean),
    sku: p.sku || '',
    productCode: p.productCode || '',
    tags: (p.tags || []).filter(Boolean),
    subcategory: p.subcategory || '',
  };
}

// ---- Google Sheet catalogue (synced into MongoDB; NO prices here) ----
function fromSheetProduct(p, categoryImage) {
  // No picture in the Sheet -> neutral "Photo coming soon" card (not a misleading stock photo).
  const image = p.image || NO_PHOTO_IMAGE;
  return {
    ...normalizeProduct({ ...p, id: `sheet-${p.product_id}`, image: p.image || image, gallery: (p.gallery || []).slice(1) }),
    image,
    gallery: (p.gallery && p.gallery.length ? p.gallery : [image]),
    sku: p.product_id,
    productCode: '',
    productId: p.product_id,
    stockStatus: p.stock_status || '',
    pump: p.pump || null,
    tags: [p.subcategory, p.tab].filter(Boolean),
  };
}

// Cached for 60 s and tagged so the cron / "Sync now" refresh it instantly.
const loadSheetCatalog = unstable_cache(async () => {
  let rows = await readSyncedProducts();
  if (!rows.length && isCatalogSheetConfigured()) {
    // First run: nothing synced yet -> sync once, then read.
    const res = await syncCatalogFromSheet({ trigger: 'auto-first-run' });
    if (res.ok) rows = await readSyncedProducts();
  }
  if (!rows.length) return null;
  const cats = tabCategories();
  const imgBySlug = Object.fromEntries(cats.map((c) => [c.slug, c.image]));
  const products = rows.map((r) => fromSheetProduct(r, imgBySlug[r.category]))
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name));
  const categories = cats.map((c) => ({ ...c, productCount: products.filter((p) => p.category === c.slug).length }));
  const brandMap = new Map();
  products.forEach((p) => {
    const known = mock.brands.find((b) => b.slug === p.brand);
    const cur = brandMap.get(p.brand) || {
      id: `brand-${p.brand}`, name: p.brandName, slug: p.brand,
      description: known?.description || `${p.brandName} products available at our showroom.`,
      image: known?.image || p.image, productCount: 0,
    };
    cur.productCount += 1;
    brandMap.set(p.brand, cur);
  });
  const brands = [...brandMap.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { products, categories, brands };
}, ['sheet-catalog-v1'], { tags: [CATALOG_TAG], revalidate: CATALOG_REVALIDATE_SECONDS });

function normalizeCategory(c) {
  return {
    id: c.id, name: c.name, slug: c.slug, icon: c.icon || 'Package',
    description: c.description || '', image: cdn(c.image) || PLACEHOLDER_IMAGE,
    order: c.order ?? 100, productCount: c.productCount ?? 0,
  };
}

function normalizeBrand(b) {
  return {
    id: b.id, name: b.name, slug: b.slug, description: b.description || '',
    image: cdn(b.image) || PLACEHOLDER_IMAGE, productCount: b.productCount ?? 0,
  };
}

async function sanityFetch(query) {
  return client.fetch(query, {}, { next: { revalidate: CATALOG_REVALIDATE_SECONDS } });
}

// Loads the whole catalog once per request (React cache) and once per
// revalidation window on the server (Next data cache).
export const loadCatalog = cache(async () => {
  // 1) Google Sheet (single source of truth once synced)
  if (process.env.MONGO_URL) {
    try {
      const sheet = await loadSheetCatalog();
      if (sheet?.products?.length) return { source: 'sheet', ...sheet };
    } catch (err) {
      console.error('[catalog] sheet catalogue unavailable, falling back:', err?.message || err);
    }
  }
  // 2) Sanity CMS, 3) local demo data
  if (!isSanityConfigured || !client) {
    return { source: 'demo', products: mock.products, categories: mock.categories, brands: mock.brands };
  }
  try {
    const [products, categories, brands] = await Promise.all([
      sanityFetch(ALL_PRODUCTS_QUERY), sanityFetch(ALL_CATEGORIES_QUERY), sanityFetch(ALL_BRANDS_QUERY),
    ]);
    return {
      source: 'sanity',
      products: (products || []).map(normalizeProduct),
      categories: (categories || []).map(normalizeCategory),
      brands: (brands || []).map(normalizeBrand),
    };
  } catch (err) {
    console.error('[catalog] Sanity fetch failed, falling back to demo data:', err?.message || err);
    return { source: 'demo-fallback', products: mock.products, categories: mock.categories, brands: mock.brands };
  }
});

// ---- Products ----
export async function getAllProducts() { return (await loadCatalog()).products; }
export async function getProductBySlug(slug) {
  return (await loadCatalog()).products.find((p) => p.slug === slug) || null;
}
export async function getProductsByCategory(slug) {
  return (await loadCatalog()).products.filter((p) => p.category === slug);
}
export async function getProductsByBrand(slug) {
  return (await loadCatalog()).products.filter((p) => p.brand === slug);
}
export async function getRelatedProducts(product, limit = 4) {
  if (!product) return [];
  const { products } = await loadCatalog();
  const byId = (product.relatedProductIds || []).map((id) => products.find((p) => p.id === id)).filter(Boolean);
  if (byId.length >= limit) return byId.slice(0, limit);
  const extra = products.filter((p) => p.category === product.category && p.id !== product.id && !byId.includes(p));
  return [...byId, ...extra].slice(0, limit);
}
export async function getSameBrandProducts(product, limit = 4) {
  if (!product) return [];
  return (await loadCatalog()).products.filter((p) => p.brand === product.brand && p.id !== product.id).slice(0, limit);
}
export async function getAlternativeProducts(product, limit = 4) {
  if (!product) return [];
  return (await loadCatalog()).products
    .filter((p) => p.category === product.category && p.brand !== product.brand && p.id !== product.id)
    .slice(0, limit);
}
export async function getFeaturedProducts() { return (await loadCatalog()).products.filter((p) => p.featured); }
export async function getNewArrivals() { return (await loadCatalog()).products.filter((p) => p.newArrival); }
export async function getPopularProducts() { return (await loadCatalog()).products.filter((p) => p.popular); }

// ---- Categories / Brands ----
export async function getAllCategories() { return (await loadCatalog()).categories; }
export async function getCategoryBySlug(slug) {
  return (await loadCatalog()).categories.find((c) => c.slug === slug) || null;
}
export async function getAllBrands() { return (await loadCatalog()).brands; }
export async function getBrandBySlug(slug) {
  return (await loadCatalog()).brands.find((b) => b.slug === slug) || null;
}

// ---- Search ----
export async function searchProducts(query) {
  const { products, brands, categories } = await loadCatalog();
  return mock.filterProductsByQuery(products, query, { brands, categories });
}

// Lightweight suggestions for the header / hero search dropdown.
export async function searchSuggestions(query, limit = 6) {
  const { products, brands, categories } = await loadCatalog();
  const tokens = mock.tokenizeQuery(query);
  if (!tokens.length) return { products: [], categories: [], brands: [], total: 0 };
  const all = mock.filterProductsByQuery(products, query, { brands, categories });
  const brandName = (p) => p.brandName || brands.find((b) => b.slug === p.brand)?.name || p.brand;
  const categoryName = (p) => p.categoryName || categories.find((c) => c.slug === p.category)?.name || p.category;
  const matchName = (name) => tokens.every((t) => (name || '').toLowerCase().includes(t));
  return {
    total: all.length,
    products: all.slice(0, limit).map((p) => ({
      id: p.id, name: p.name, slug: p.slug, image: p.image,
      brandName: brandName(p), categoryName: categoryName(p),
    })),
    categories: categories.filter((c) => matchName(c.name)).slice(0, 3).map((c) => ({ id: c.id, name: c.name, slug: c.slug })),
    brands: brands.filter((b) => matchName(b.name)).slice(0, 3).map((b) => ({ id: b.id, name: b.name, slug: b.slug })),
  };
}

// Convenience for pages that need everything at once.
export async function getCatalogSource() { return (await loadCatalog()).source; }
