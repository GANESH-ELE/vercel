// =============================================================
// GOOGLE SHEETS PRODUCT CATALOG (server-only)
// -------------------------------------------------------------
// The Google Sheet is the single source of truth for product TEXT
// and PRICES. syncCatalogFromSheet() reads every tab in ONE batchGet,
// upserts products into MongoDB keyed by product_id and deletes
// products whose rows were removed. Prices are written to a separate
// `catalog_prices` collection that public pages never read.
//
// Triggered by: the daily Vercel Cron (/api/cron/sync-catalog), the
// admin "Sync now" button (/api/admin/sync) and, once, automatically
// when the site finds no synced products yet.
// =============================================================

import { google } from 'googleapis';
import { revalidatePath, revalidateTag } from 'next/cache';
import { getDb } from './db';
import * as mock from './data';
import { parseRanges, rangesText } from './pump-ranges';

export const CATALOG_TAG = 'catalog';

// ---- Tabs = main categories (order = site order) ----
export const DEFAULT_TABS = [
  'Electrical', 'Plumbing', 'Hardware', 'Sanitary', 'Berger Paints', 'Water Tanks',
  'Pipes & Fittings', 'Bathroom & Kitchen', 'Domestic Pumps', 'Tools & Adhesives',
];

const mockCat = (slug) => mock.categories.find((c) => c.slug === slug) || mock.categories[0];
const TAB_META = {
  'Electrical': { icon: 'Zap', like: 'electrical', description: 'Wires, cables, switches, MCBs, lights, fans and electrical essentials.' },
  'Plumbing': { icon: 'Wrench', like: 'plumbing', description: 'Valves, connectors, taps and everything to keep water flowing.' },
  'Hardware': { icon: 'Hammer', like: 'hardware', description: 'Locks, hinges, fasteners and general hardware.' },
  'Sanitary': { icon: 'Bath', like: 'sanitaryware', description: 'Water closets, wash basins and complete sanitaryware.' },
  'Berger Paints': { icon: 'PaintBucket', like: 'berger-paints', description: 'Interior and exterior emulsions, primers and finishes from Berger.' },
  'Water Tanks': { icon: 'Droplets', like: 'water-tanks', description: 'Overhead and loft water storage tanks in multiple capacities.' },
  'Pipes & Fittings': { icon: 'GitBranch', like: 'pipes-and-fittings', description: 'PVC, CPVC and UPVC pipes with elbows, couplers and fittings.' },
  'Bathroom & Kitchen': { icon: 'ShowerHead', like: 'bathroom-fittings', description: 'Taps, mixers, showers, sinks and kitchen fittings.' },
  'Domestic Pumps': { icon: 'Gauge', like: 'plumbing', description: 'Self-priming, monoblock, submersible and pressure pumps for homes.' },
  'Tools & Adhesives': { icon: 'Drill', like: 'tools-and-accessories', description: 'Power tools, hand tools, adhesives and sealants.' },
};

export function slugify(v) {
  return String(v || '').toLowerCase().replace(/&/g, ' and ').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
}

export function getCatalogTabs() {
  try {
    const raw = process.env.GOOGLE_CATALOG_TABS;
    const tabs = raw ? JSON.parse(raw) : null;
    if (Array.isArray(tabs) && tabs.length) return tabs.map(String);
  } catch { /* fall through to defaults */ }
  return DEFAULT_TABS;
}

export function tabCategories() {
  return getCatalogTabs().map((name, i) => {
    const meta = TAB_META[name] || { icon: 'Package', like: '', description: '' };
    return {
      id: `tab-${slugify(name)}`, name, slug: slugify(name), icon: meta.icon,
      description: meta.description, image: mockCat(meta.like).image, order: i,
    };
  });
}

export function catalogSheetId() {
  return process.env.GOOGLE_CATALOG_SHEET_ID || process.env.GOOGLE_SHEETS_ID || '';
}

export function isCatalogSheetConfigured() {
  return !!(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY && catalogSheetId());
}

// ---- Cell parsing helpers ----
const str = (v) => (v == null ? '' : String(v)).trim();
const splitList = (v) => str(v).split(/\r?\n|;|\|/).map((s) => s.trim().replace(/^[-•*]\s*/, '')).filter(Boolean);

// "Size: 3/4 inch; Material: CPVC" or one "Label: Value" per line ("=" also works).
export function parseSpecs(v) {
  return splitList(v).map((line) => {
    const m = line.match(/^([^:=]+)[:=]\s*(.+)$/);
    return m ? { label: m[1].trim(), value: m[2].trim() } : { label: 'Feature', value: line };
  }).filter((s) => s.label && s.value);
}

export function parsePrice(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return { price: v, text: '' };
  const s = str(v);
  if (!s) return { price: null, text: '' };
  const n = Number(s.replace(/[₹,\s]|rs\.?|inr/gi, ''));
  return Number.isFinite(n) && /\d/.test(s) ? { price: n, text: '' } : { price: null, text: s.slice(0, 60) };
}

export function mapStock(v) {
  const s = str(v).toLowerCase();
  if (!s) return mock.AVAILABILITY.ENQUIRE;
  if (/made|order|request/.test(s)) return mock.AVAILABILITY.MADE_TO_ORDER;
  if (/out|no\b|^0$|unavailable|sold/.test(s)) return mock.AVAILABILITY.ENQUIRE;
  if (/in ?stock|available|yes|^y$|ready|true/.test(s)) return mock.AVAILABILITY.AVAILABLE;
  return mock.AVAILABILITY.ENQUIRE;
}

// image_ref: web link(s), Google Drive share links, or file names in /public/products.
export function resolveImageRefs(v) {
  return splitList(String(v || '').replace(/,(?=\s*(https?:|\S+\.(?:jpe?g|png|webp|gif)))/gi, '\n')).map((ref) => {
    const drive = ref.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{10,})/);
    if (drive) return `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w1000`;
    if (/^https?:\/\//i.test(ref)) return ref;
    return `/products/${ref.replace(/^\/+/, '').replace(/^products\//, '')}`;
  });
}

const truthy = (v) => /^(true|yes|y|1|featured)$/i.test(str(v));

const HEADER_ALIASES = {
  id: 'product_id', productid: 'product_id', sku: 'product_id',
  title: 'name', product_name: 'name',
  sub_category: 'category', subcategory: 'category',
  description: 'long_description', short_desc: 'short_description', long_desc: 'long_description',
  specs: 'specifications', specification: 'specifications', application: 'applications',
  stock: 'stock_status', availability: 'stock_status', status: 'stock_status',
  image: 'image_ref', images: 'image_ref', image_url: 'image_ref',
  head: 'head_meters', head_m: 'head_meters', delivery_size: 'delivery_pipe_size', suction_size: 'suction_pipe_size',
  max_retail_price: 'mrp', list_price: 'mrp', sale_price: 'selling_price', our_price: 'selling_price',
  head_ft: 'head_feet', head_in_feet: 'head_feet', body: 'body_type', pump_body: 'body_type',
  delivery_range: 'delivery_range_feet_lpm', range_lpm: 'delivery_range_feet_lpm', delivery_range_lpm: 'delivery_range_feet_lpm',
};
const normHeader = (h) => {
  const k = str(h).toLowerCase().replace(/[()]/g, '').replace(/[\s-]+/g, '_');
  return HEADER_ALIASES[k] || k;
};

const FT_PER_M = 3.28084;
const normBody = (v) => {
  const t = str(v);
  if (!t) return '';
  if (/stainless|^ss\b/i.test(t)) return 'SS';
  if (/cast|^ci\b/i.test(t)) return 'CI';
  return t;
};
const BODY_LABEL = { SS: 'SS (Stainless Steel)', CI: 'CI (Cast Iron)' };
const feet = (x) => String(Math.round(x * 10) / 10);

// rows[0] is the header row. Returns { products, prices, warnings }.
export function parseTab(tabName, rows) {
  const warnings = [];
  const products = [];
  const prices = [];
  if (!rows?.length) return { products, prices, warnings };
  const headers = rows[0].map(normHeader);
  const col = (row, key) => { const i = headers.indexOf(key); return i >= 0 ? row[i] : undefined; };
  if (!headers.includes('product_id') || !headers.includes('name')) {
    warnings.push(`${tabName}: header row must include product_id and name`);
    return { products, prices, warnings };
  }
  const category = slugify(tabName);
  rows.slice(1).forEach((row, idx) => {
    const rowNo = idx + 2;
    if (!row || row.every((c) => str(c) === '')) return; // blank row
    const productId = str(col(row, 'product_id'));
    const name = str(col(row, 'name'));
    if (!productId || !name) { warnings.push(`${tabName} row ${rowNo}: missing product_id or name — skipped`); return; }

    const brandName = str(col(row, 'brand'));
    const specifications = parseSpecs(col(row, 'specifications'));
    // ---- Pump fields (Domestic Pumps tab). Head is stored and shown in FEET. ----
    const pump = {};
    const put = (key, label, val, shown) => {
      if (val === '' || val == null) return;
      pump[key] = val;
      if (!specifications.some((x) => x.label.toLowerCase() === label.toLowerCase())) specifications.push({ label, value: shown ?? String(val) });
    };
    put('phase', 'Phase', str(col(row, 'phase')));
    put('type', 'Pump Type', str(col(row, 'type')));
    put('hp', 'Power (HP)', str(col(row, 'hp')));
    const body = normBody(col(row, 'body_type'));
    put('body_type', 'Body Type', body, BODY_LABEL[body] || body);
    const hf = parseFloat(String(col(row, 'head_feet') ?? '').replace(/,/g, ''));
    const hm = parseFloat(String(col(row, 'head_meters') ?? '').replace(/,/g, ''));
    // 0 (or blank) means "not filled in yet", not a real head.
    const headRaw = Number.isFinite(hf) ? hf : Number.isFinite(hm) ? hm * FT_PER_M : null;
    const headFeet = headRaw != null && headRaw > 0 ? headRaw : null;
    if (headFeet != null) put('head_feet', 'Max Head (ft)', Math.round(headFeet * 10) / 10, `${feet(headFeet)} ft`);
    put('delivery_pipe_size', 'Delivery Pipe Size', str(col(row, 'delivery_pipe_size')));
    put('suction_pipe_size', 'Suction Pipe Size', str(col(row, 'suction_pipe_size')));
    const rawRanges = str(col(row, 'delivery_range_feet_lpm'));
    const ranges = parseRanges(rawRanges);
    if (rawRanges && !ranges.length) warnings.push(`${tabName} row ${rowNo}: delivery_range_feet_lpm could not be read (use 0-50:100; 50-75:90) — ignored`);
    if (ranges.length) put('ranges', 'Delivery Range (ft) & LPM', ranges, rangesText(ranges));
    const images = resolveImageRefs(col(row, 'image_ref'));
    // selling_price wins; the older single "price" column still works.
    const sellingRaw = str(col(row, 'selling_price')) !== '' ? col(row, 'selling_price') : col(row, 'price');
    const { price, text } = parsePrice(sellingRaw);
    const mrp = parsePrice(col(row, 'mrp')).price;
    const stockRaw = str(col(row, 'stock_status'));

    products.push({
      product_id: productId,
      name,
      tab: tabName,
      category,
      categoryName: tabName,
      subcategory: str(col(row, 'category')),
      brand: slugify(brandName) || 'generic',
      brandName: brandName || 'Generic',
      shortDescription: str(col(row, 'short_description')).slice(0, 300),
      description: str(col(row, 'long_description')),
      specifications,
      applications: splitList(col(row, 'applications')),
      availability: mapStock(stockRaw),
      stock_status: stockRaw,
      image: images[0] || '',
      gallery: images,
      featured: truthy(col(row, 'featured')),
      pump: Object.keys(pump).length ? pump : undefined,
      row: rowNo,
    });
    prices.push({ product_id: productId, price, price_text: text, mrp });
  });
  return { products, prices, warnings };
}

// ---- Google Sheets API v4 ----
function sheetsClient() {
  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: String(process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n').replace(/^"|"$/g, ''),
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
  });
  return google.sheets({ version: 'v4', auth });
}

const quoteTab = (name) => `'${String(name).replace(/'/g, "''")}'`;
const statusOf = (e) => Number(e?.response?.status ?? e?.code ?? 0);

function friendlyError(e) {
  const s = statusOf(e);
  const msg = e?.response?.data?.error?.message || e?.message || 'Google Sheets request failed';
  if (s === 403) return /quota|rate/i.test(msg) ? 'Google quota reached — try again in a minute.' : 'Access denied: share the Sheet with the service-account email (Viewer).';
  if (s === 404) return 'Sheet not found: check GOOGLE_CATALOG_SHEET_ID (the part between /d/ and /edit).';
  if (s === 429) return 'Google quota reached — try again in a minute.';
  if (s === 400) return `Google rejected the request: ${msg}`;
  if (/invalid_grant|private key|PEM|DECODER/i.test(msg)) return 'Service-account key is invalid — re-enter GOOGLE_PRIVATE_KEY.';
  return `Google Sheets error${s ? ` ${s}` : ''}: ${msg}`;
}

async function withRetry(fn, attempts = 3) {
  for (let i = 0; ; i += 1) {
    try { return await fn(); } catch (e) {
      const s = statusOf(e);
      const retry = [429, 500, 502, 503, 504].includes(s) || (s === 403 && /quota|rate/i.test(e?.message || ''));
      if (!retry || i >= attempts - 1) throw e;
      await new Promise((r) => setTimeout(r, Math.min(6000, 600 * 2 ** i) + Math.random() * 250));
    }
  }
}

// Reads every configured tab (header + rows). Missing tabs are reported, not fatal.
export async function readCatalogSheet() {
  const sheets = sheetsClient();
  const spreadsheetId = catalogSheetId();
  const wanted = getCatalogTabs();
  const meta = await withRetry(() => sheets.spreadsheets.get({ spreadsheetId, fields: 'sheets.properties.title' }, { timeout: 20000 }));
  const existing = (meta.data.sheets || []).map((s) => s.properties.title);
  const find = (t) => existing.find((e) => e.trim().toLowerCase() === t.trim().toLowerCase());
  const present = wanted.filter((t) => find(t));
  const missing = wanted.filter((t) => !find(t));
  if (!present.length) return { tabs: [], missing, found: existing };
  const res = await withRetry(() => sheets.spreadsheets.values.batchGet({
    spreadsheetId,
    ranges: present.map((t) => `${quoteTab(find(t))}!A1:Z`),
    majorDimension: 'ROWS',
    valueRenderOption: 'UNFORMATTED_VALUE',
  }, { timeout: 25000 }));
  const tabs = (res.data.valueRanges || []).map((vr, i) => ({ name: present[i], rows: vr.values || [] }));
  return { tabs, missing };
}

// ---- Sync ----
const META_KEY = 'sheet_sync';

export async function getSyncStatus() {
  const db = await getDb();
  if (!db) return null;
  return db.collection('catalog_meta').findOne({ key: META_KEY }, { projection: { _id: 0, lock_until: 0 } });
}

export async function syncCatalogFromSheet({ trigger = 'manual', by = '', reader = readCatalogSheet } = {}) {
  if (reader === readCatalogSheet && !isCatalogSheetConfigured()) return { ok: false, error: 'Google Sheet is not connected yet (service-account keys and Sheet ID missing).' };
  const db = await getDb();
  if (!db) return { ok: false, error: 'Database is not configured (MONGO_URL).' };
  const metaCol = db.collection('catalog_meta');
  const now = new Date();

  // Simple lock so two clicks / cron + click don't overlap.
  const lock = await metaCol.findOneAndUpdate(
    { key: META_KEY, $or: [{ lock_until: { $exists: false } }, { lock_until: { $lt: now } }] },
    { $set: { lock_until: new Date(now.getTime() + 90_000) }, $setOnInsert: { key: META_KEY } },
    { upsert: false, returnDocument: 'after' }
  ).catch(() => null);
  if (!lock) {
    const exists = await metaCol.findOne({ key: META_KEY });
    if (exists) return { ok: false, error: 'A sync is already running — try again in a minute.' };
    await metaCol.insertOne({ key: META_KEY, lock_until: new Date(now.getTime() + 90_000) });
  }

  const started = Date.now();
  try {
    const { tabs, missing, found } = await reader();
    const warnings = missing.map((t) => `Tab "${t}" not found in the Sheet`);
    let products = [];
    let prices = [];
    const perTab = {};
    tabs.forEach((t) => {
      const parsed = parseTab(t.name, t.rows);
      perTab[t.name] = parsed.products.length;
      products.push(...parsed.products);
      prices.push(...parsed.prices);
      warnings.push(...parsed.warnings);
    });

    // product_id must be unique across all tabs: keep the first.
    const seen = new Set();
    products = products.filter((p) => {
      if (seen.has(p.product_id)) { warnings.push(`Duplicate product_id "${p.product_id}" in ${p.tab} row ${p.row} — skipped`); return false; }
      seen.add(p.product_id); return true;
    });
    prices = prices.filter((p) => seen.has(p.product_id));

    // Safety: never wipe the live catalogue because of an empty read.
    if (!products.length) {
      throw new Error(tabs.length ? 'The Sheet has no product rows — nothing was changed.' : `None of the 10 catalogue tabs were found (the Sheet has: ${(found || []).join(', ') || 'no tabs'}). Create the tabs from catalog-template.xlsx — nothing was changed.`);
    }

    // Stable, unique URL slugs (keep the slug a product already had).
    const productsCol = db.collection('catalog_products');
    const pricesCol = db.collection('catalog_prices');
    await productsCol.createIndex({ product_id: 1 }, { unique: true });
    await pricesCol.createIndex({ product_id: 1 }, { unique: true });
    const prevDocs = await productsCol.find({}, { projection: { _id: 0, product_id: 1, slug: 1, deleted_at: 1 } }).toArray();
    const prevSlugs = Object.fromEntries(prevDocs.map((d) => [d.product_id, d.slug]));
    const activeBefore = new Set(prevDocs.filter((d) => !d.deleted_at).map((d) => d.product_id));
    const used = new Set();
    products.forEach((p) => {
      let slug = prevSlugs[p.product_id] || slugify(p.name) || slugify(p.product_id);
      if (used.has(slug)) slug = `${slugify(p.name)}-${slugify(p.product_id)}`;
      used.add(slug);
      p.slug = slug;
    });
    const slugById = Object.fromEntries(products.map((p) => [p.product_id, p.slug]));

    const syncedAt = new Date().toISOString();
    const ids = products.map((p) => p.product_id);
    // Soft delete: rows removed from the Sheet are marked deleted_at and hidden
    // from the site; if the row comes back, the product is restored.
    const res = await productsCol.bulkWrite(products.map((p) => ({
      updateOne: { filter: { product_id: p.product_id }, update: { $set: { ...p, synced_at: syncedAt }, $unset: { deleted_at: '' }, $setOnInsert: { created_at: syncedAt } }, upsert: true },
    })), { ordered: false });
    const del = await productsCol.updateMany({ product_id: { $nin: ids }, deleted_at: { $exists: false } }, { $set: { deleted_at: syncedAt } });
    await pricesCol.bulkWrite(prices.map((p) => ({
      updateOne: { filter: { product_id: p.product_id }, update: { $set: { ...p, slug: slugById[p.product_id], synced_at: syncedAt }, $unset: { deleted_at: '' } }, upsert: true },
    })), { ordered: false });
    await pricesCol.updateMany({ product_id: { $nin: ids }, deleted_at: { $exists: false } }, { $set: { deleted_at: syncedAt } });

    // Missing-photo report: products whose image_ref is empty (capped so the report stays small).
    const noPhoto = products.filter((p) => !p.image);
    const summary = {
      ok: true, trigger, by, synced_at: syncedAt, duration_ms: Date.now() - started,
      missing_photo_count: noPhoto.length,
      missing_photos: noPhoto.slice(0, 500).map((p) => ({ product_id: p.product_id, name: p.name, tab: p.tab, row: p.row, brand: p.brandName, slug: p.slug })),
      products: products.length,
      created: ids.filter((id) => !activeBefore.has(id)).length,
      updated: res.modifiedCount,
      deleted: del.modifiedCount,
      priced: prices.filter((p) => p.price != null).length,
      per_tab: perTab,
      warnings: warnings.slice(0, 50),
      warning_count: warnings.length,
    };
    await metaCol.updateOne({ key: META_KEY }, { $set: { ...summary, last_success_at: syncedAt, last_error: null }, $unset: { lock_until: '' } });
    try { revalidateTag(CATALOG_TAG); revalidatePath('/', 'layout'); } catch { /* outside a request (e.g. build) */ }
    return summary;
  } catch (e) {
    const error = e?.response || e?.code ? friendlyError(e) : (e?.message || 'Sync failed');
    console.error('[sheet-sync] failed:', error);
    await metaCol.updateOne({ key: META_KEY }, { $set: { ok: false, trigger, by, last_error: error, last_error_at: new Date().toISOString() }, $unset: { lock_until: '' } });
    return { ok: false, error };
  }
}

// Public product list (NO prices). Used by lib/catalog.js.
export async function readSyncedProducts() {
  const db = await getDb();
  if (!db) return [];
  return db.collection('catalog_products').find({ deleted_at: { $exists: false } }, { projection: { _id: 0, row: 0, created_at: 0 } }).toArray();
}

// Prices for approved customers / admins only. Keyed by product slug.
export async function readPrices() {
  const db = await getDb();
  if (!db) return {};
  const docs = await db.collection('catalog_prices').find({ deleted_at: { $exists: false } }, { projection: { _id: 0, slug: 1, price: 1, price_text: 1, mrp: 1 } }).toArray();
  return Object.fromEntries(docs.filter((d) => d.slug).map((d) => [d.slug, { price: d.price ?? null, mrp: d.mrp ?? null, text: d.price_text || '' }]));
}
