// =============================================================
// PUMP SELECTOR HELPERS (pure functions, safe on server + client)
// -------------------------------------------------------------
// Pump data comes from the Domestic Pumps tab of the Google Sheet
// (columns phase, type, hp, head_meters, delivery_pipe_size,
// suction_pipe_size). Prices are NOT part of this data.
// =============================================================

export const FT_PER_M = 3.28084;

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

// Turn a catalog product into a flat, filter-friendly pump record (or null).
export function toPump(p) {
  const raw = p?.pump;
  if (!raw) return null;
  const hp = parseNumber(raw.hp);
  const headM = parseNumber(raw.head_meters);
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
    hp,
    headM,
    headFt: headM == null ? null : headM * FT_PER_M,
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

export const DEFAULT_FILTERS = {
  phase: ANY, type: ANY, hp: ANY, headUnit: 'm', head: '', delivery: ANY, suction: ANY, brand: ANY,
};

// Every filter is optional ("ANY"). Head = the minimum head the customer needs.
// Suction size only applies to monoblock pumps, so it is ignored otherwise.
export function filterPumps(pumps, f) {
  const needHead = parseNumber(f.head);
  const needM = needHead == null ? null : f.headUnit === 'ft' ? needHead / FT_PER_M : needHead;
  const suctionApplies = f.type === 'Monoblock';
  return pumps.filter((p) => {
    if (f.phase !== ANY && p.phase !== f.phase) return false;
    if (f.type !== ANY && p.type !== f.type) return false;
    if (f.hp !== ANY && p.hp !== Number(f.hp)) return false;
    if (needM != null && (p.headM == null || p.headM + 0.0001 < needM)) return false;
    if (f.delivery !== ANY && p.delivery !== f.delivery) return false;
    if (suctionApplies && f.suction !== ANY && p.suction !== f.suction) return false;
    if (f.brand !== ANY && p.brand !== f.brand) return false;
    return true;
  });
}

export const phaseLabel = (p) => (p === '1' ? 'Single phase' : p === '3' ? 'Three phase' : p || '—');
export const headLabel = (p) => (p.headM == null ? '—' : `${fmtNum(p.headM)} m / ${fmtNum(p.headFt)} ft`);
