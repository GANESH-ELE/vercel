// =============================================================
// PUMP SELECTOR HELPERS (pure functions, safe on server + client)
// -------------------------------------------------------------
// Pump data comes from the Domestic Pumps tab of the Google Sheet
// (columns phase, type, hp, head_meters, delivery_pipe_size,
// suction_pipe_size). Prices are NOT part of this data.
// =============================================================

export const FT_PER_M = 3.28084;
import { parseRanges, inAnyRange, lpmAt, maxRangeFeet } from './pump-ranges';

const clean = (v) => (v == null ? '' : String(v)).trim();

// "1", "Single", "1 phase", "1-Phase" -> '1'   |   "3", "Three", "3 Phase" -> '3'
export function normPhase(v) {
  const s = clean(v).toLowerCase();
  if (!s) return '';
  if (/^(1|single|one)\b|\b(1|single|one)[\s-]*ph/.test(s)) return '1';
  if (/^(3|three)\b|\b(3|three)[\s-]*ph/.test(s)) return '3';
  const n = parseFloat(s);
  return n === 1 ? '1' : n === 3 ? '3' : '';
}

// Anything containing "submers" is Submersible, "mono" is Monoblock.
export function normType(v) {
  const s = clean(v).toLowerCase();
  if (!s) return '';
  if (s.includes('submers')) return 'Submersible';
  if (s.includes('mono')) return 'Monoblock';
  return clean(v);
}

// "1.5 HP", "1,5", "1 1/2" are all understood; returns a number or null.
export function parseNumber(v) {
  const s = clean(v).replace(',', '.');
  const frac = s.match(/^(\d+)\s+(\d+)\/(\d+)/);
  if (frac) return Number(frac[1]) + Number(frac[2]) / Number(frac[3]);
  const m = s.match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}

export const fmtNum = (n) => (n == null ? '' : String(Math.round(n * 100) / 100));

// Display text for a pipe size as typed in the Sheet ("25mm" -> "25 mm").
export function normSize(v) {
  return clean(v).replace(/(\d)\s*(mm|inch|in|"|cm)\b/i, (_, d, u) => `${d} ${u.toLowerCase() === 'in' ? 'inch' : u.toLowerCase()}`);
}

// SS / CI body material. Anything else is kept as typed.
export function normBody(v) {
  const s = clean(v);
  if (!s) return '';
  if (/stainless|^ss\b/i.test(s)) return 'SS';
  if (/cast|^ci\b/i.test(s)) return 'CI';
  return s;
}
export const BODY_LABEL = { SS: 'SS (Stainless Steel)', CI: 'CI (Cast Iron)' };
export const BODY_OPTIONS = [{ value: 'SS', label: BODY_LABEL.SS }, { value: 'CI', label: BODY_LABEL.CI }];

// Turn a catalog product into a flat, filter-friendly pump record (or null).
// ALL water-head values are in FEET. Old data that only has head_meters is converted.
export function toPump(p) {
  const raw = p?.pump;
  if (!raw) return null;
  const hp = parseNumber(raw.hp);
  const ranges = parseRanges(raw.ranges ?? raw.delivery_range_feet_lpm);
  const ft = parseNumber(raw.head_feet);
  const m = parseNumber(raw.head_meters);
  const maxFromRanges = maxRangeFeet(ranges);
  const headFt = ft != null ? ft : m != null ? m * FT_PER_M : maxFromRanges;
  return {
    slug: p.slug,
    id: p.id || p.product_id || p.slug,
    name: p.name,
    brand: p.brandName || p.brand || '',
    image: p.image || '',
    availability: p.availability || '',
    shortDescription: p.shortDescription || '',
    specifications: p.specifications || [],
    applications: p.applications || [],
    phase: normPhase(raw.phase),
    type: normType(raw.type),
    body: normBody(raw.body_type),
    hp,
    headFt,
    ranges,
    delivery: normSize(raw.delivery_pipe_size),
    suction: normSize(raw.suction_pipe_size),
  };
}

export const toPumps = (products = []) => products.map(toPump).filter(Boolean);

const sizeKey = (s) => parseNumber(s) ?? 0;
const uniq = (arr) => [...new Set(arr.filter(Boolean))];

// Option lists for every dropdown, built from the actual Sheet data.
export function pumpOptions(pumps) {
  return {
    phases: uniq(pumps.map((p) => p.phase)).sort(),
    types: uniq(pumps.map((p) => p.type)).sort(),
    hps: uniq(pumps.map((p) => p.hp).filter((n) => n != null)).sort((a, b) => a - b),
    deliveries: uniq(pumps.map((p) => p.delivery)).sort((a, b) => sizeKey(a) - sizeKey(b)),
    suctions: uniq(pumps.map((p) => p.suction)).sort((a, b) => sizeKey(a) - sizeKey(b)),
    brands: uniq(pumps.map((p) => p.brand)).sort((a, b) => a.localeCompare(b)),
  };
}

export const ANY = 'any';

// body = list of ticked body types (empty = ANY). head = delivery head in FEET.
export const DEFAULT_FILTERS = {
  phase: ANY, type: ANY, hp: ANY, head: '', delivery: ANY, suction: ANY, brand: ANY, body: [],
};

// Does this pump work at the requested head (feet)?
//  - pump has delivery ranges  -> the head must fall inside ANY range (ends included)
//  - pump has no ranges        -> fall back to its max head (head must be <= max head)
export function worksAtHead(p, head) {
  if (p.ranges?.length) return inAnyRange(p.ranges, head);
  return p.headFt != null && head <= p.headFt + 0.0001;
}
export const flowAtHead = (p, head) => (p.ranges?.length ? lpmAt(p.ranges, head) : null);

// Every filter is optional (\"ANY\"). Suction size only applies to monoblock pumps.
export function filterPumps(pumps, f) {
  const head = parseNumber(f.head);
  const suctionApplies = f.type === 'Monoblock';
  const bodies = f.body || [];
  return pumps.filter((p) => {
    if (f.phase !== ANY && p.phase !== f.phase) return false;
    if (f.type !== ANY && p.type !== f.type) return false;
    if (f.hp !== ANY && p.hp !== Number(f.hp)) return false;
    if (head != null && !worksAtHead(p, head)) return false;
    if (f.delivery !== ANY && p.delivery !== f.delivery) return false;
    if (suctionApplies && f.suction !== ANY && p.suction !== f.suction) return false;
    if (f.brand !== ANY && p.brand !== f.brand) return false;
    if (bodies.length && !bodies.includes(p.body)) return false;
    return true;
  });
}

export const phaseLabel = (p) => (p === '1' ? 'Single phase' : p === '3' ? 'Three phase' : p || '\u2014');
export const headLabel = (p) => (p.headFt == null ? '\u2014' : `${fmtNum(Math.round(p.headFt * 10) / 10)} ft`);
export const bodyLabel = (p) => BODY_LABEL[p.body] || p.body || '\u2014';
