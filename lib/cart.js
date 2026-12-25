'use client';

// =============================================================
// QUOTATION CART STORE (client-only, special customers)
// -------------------------------------------------------------
// Stores { slug, name, brandName, sku, image, qty } in localStorage.
// It never stores prices — prices are looked up from the signed-in
// customer's /api/prices data when the cart page is shown.
// =============================================================

import { useSyncExternalStore, useCallback } from 'react';

export const CART_MAX_QTY = 9999;
const KEY = 'sge-quote-cart';
const EVT = 'sge-quote-cart-change';
const EMPTY = [];

let cache = null;
let cacheRaw = null;

function read() {
  if (typeof window === 'undefined') return EMPTY;
  try {
    const raw = window.localStorage.getItem(KEY) || '[]';
    if (raw === cacheRaw && cache) return cache;
    const parsed = JSON.parse(raw);
    cacheRaw = raw;
    cache = Array.isArray(parsed) ? parsed.filter((x) => x && x.slug && x.qty > 0) : EMPTY;
    return cache;
  } catch {
    return EMPTY;
  }
}

function write(items) {
  if (typeof window === 'undefined') return;
  const raw = JSON.stringify(items);
  window.localStorage.setItem(KEY, raw);
  cacheRaw = raw;
  cache = items;
  window.dispatchEvent(new Event(EVT));
}

function subscribe(cb) {
  window.addEventListener(EVT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener('storage', cb);
  };
}

const clampQty = (n) => Math.max(1, Math.min(CART_MAX_QTY, Math.floor(Number(n)) || 1));

export function useCart() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);

  const add = useCallback((product, qty = 1) => {
    if (!product?.slug) return;
    const cur = read();
    const found = cur.find((i) => i.slug === product.slug);
    if (found) {
      write(cur.map((i) => (i.slug === product.slug ? { ...i, qty: clampQty(i.qty + qty) } : i)));
    } else {
      write([...cur, {
        slug: product.slug, name: product.name, brandName: product.brandName || '',
        sku: product.sku || '', image: product.image || '', qty: clampQty(qty),
      }]);
    }
  }, []);
  const setQty = useCallback((slug, qty) => write(read().map((i) => (i.slug === slug ? { ...i, qty: clampQty(qty) } : i))), []);
  const remove = useCallback((slug) => write(read().filter((i) => i.slug !== slug)), []);
  const clear = useCallback(() => write([]), []);
  const qtyOf = useCallback((slug) => items.find((i) => i.slug === slug)?.qty || 0, [items]);

  return { items, count: items.length, units: items.reduce((n, i) => n + i.qty, 0), add, setQty, remove, clear, qtyOf };
}
