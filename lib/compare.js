'use client';

// =============================================================
// COMPARE STORE (client-only)
// -------------------------------------------------------------
// Up to 4 products, persisted in localStorage and shared across
// tabs/components via useSyncExternalStore. Items are stored as
// small objects { slug, name, image } so the tray can render
// without fetching the catalog.
// =============================================================

import { useSyncExternalStore, useCallback } from 'react';

export const COMPARE_MAX = 4;
const KEY = 'sge-compare';
const EVT = 'sge-compare-change';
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
    cache = Array.isArray(parsed) ? parsed.filter((x) => x && x.slug).slice(0, COMPARE_MAX) : EMPTY;
    return cache;
  } catch {
    return EMPTY;
  }
}

function write(items) {
  const next = (items || []).filter((x) => x && x.slug).slice(0, COMPARE_MAX);
  window.localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVT));
}

function subscribe(cb) {
  const onStorage = (e) => { if (!e.key || e.key === KEY) cb(); };
  window.addEventListener(EVT, cb);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener('storage', onStorage);
  };
}

export function toCompareItem(p) {
  return { slug: p.slug, name: p.name, image: p.image };
}

export function useCompare() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);

  const has = useCallback((slug) => items.some((i) => i.slug === slug), [items]);

  // Returns 'added' | 'removed' | 'full'
  const toggle = useCallback((product) => {
    const current = read();
    if (current.some((i) => i.slug === product.slug)) {
      write(current.filter((i) => i.slug !== product.slug));
      return 'removed';
    }
    if (current.length >= COMPARE_MAX) return 'full';
    write([...current, toCompareItem(product)]);
    return 'added';
  }, []);

  const remove = useCallback((slug) => write(read().filter((i) => i.slug !== slug)), []);
  const clear = useCallback(() => write([]), []);
  const setAll = useCallback((list) => write(list), []);

  return { items, count: items.length, has, toggle, remove, clear, setAll, max: COMPARE_MAX };
}
