// =============================================================
// DELIVERY RANGE <-> LPM  (pure, safe on server + client)
// -------------------------------------------------------------
// A pump can list several delivery-head ranges (in FEET) with the
// water flow (litres per minute) it gives in each range.
//
// In the Google Sheet column  delivery_range_feet_lpm  you can type EITHER:
//   easy text :  0-50:100; 50-75:90; 75-100:80        (from-to : LPM)
//   or JSON   :  [{"range_start_feet":0,"range_end_feet":50,"lpm":100}, ...]
// =============================================================

const n = (v) => {
  const x = Number(String(v ?? '').replace(/,/g, '').trim());
  return Number.isFinite(x) ? x : null;
};

function clean(list) {
  return list
    .filter((r) => r.from != null && r.to != null && r.lpm != null && r.from >= 0 && r.to >= r.from && r.lpm >= 0)
    .sort((a, b) => a.from - b.from || a.to - b.to);
}

const TEXT_RANGE = /(\d+(?:\.\d+)?)\s*(?:-|\u2013|\u2014|to)\s*(\d+(?:\.\d+)?)\s*(?:ft|feet)?\s*(?:[:=@]|->|\u2192)?\s*(\d+(?:\.\d+)?)\s*(?:lpm)?/gi;

export function parseRanges(input) {
  if (input == null || input === '') return [];
  if (Array.isArray(input)) {
    return clean(input.map((r) => ({
      from: n(r.from ?? r.range_start_feet ?? r.start ?? r.min),
      to: n(r.to ?? r.range_end_feet ?? r.end ?? r.max),
      lpm: n(r.lpm ?? r.LPM ?? r.flow),
    })));
  }
  const s = String(input).trim();
  if (s.startsWith('[') || s.startsWith('{')) {
    try {
      const j = JSON.parse(s);
      return parseRanges(Array.isArray(j) ? j : [j]);
    } catch { /* fall through to text format */ }
  }
  const out = [];
  let m;
  TEXT_RANGE.lastIndex = 0;
  while ((m = TEXT_RANGE.exec(s))) out.push({ from: n(m[1]), to: n(m[2]), lpm: n(m[3]) });
  return clean(out);
}

// Pump is OK for this head when the head lies inside ANY of its ranges (both ends included).
export const matchingRanges = (ranges, head) => (ranges || []).filter((r) => head >= r.from && head <= r.to);
export const inAnyRange = (ranges, head) => matchingRanges(ranges, head).length > 0;

// Flow at a head. If two ranges touch at the boundary (50 in 0-50 and 50-75) the lower flow is reported (safer).
export function lpmAt(ranges, head) {
  const hits = matchingRanges(ranges, head);
  return hits.length ? Math.min(...hits.map((r) => r.lpm)) : null;
}

const f = (x) => String(Math.round(x * 100) / 100);
export const rangeLabel = (r) => `${f(r.from)}\u2013${f(r.to)} ft`;
export const rangesText = (ranges) => (ranges || []).map((r) => `${rangeLabel(r)}: ${f(r.lpm)} LPM`).join('; ');
export const maxRangeFeet = (ranges) => (ranges?.length ? Math.max(...ranges.map((r) => r.to)) : null);
