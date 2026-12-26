// =============================================================
// PRICING HELPERS (pure, safe on server + client)
// -------------------------------------------------------------
// MRP + Selling price + Savings. Format: ₹1,234.00  ·  Save ₹X (Y%)
// Savings % = ((MRP - Selling) / MRP) * 100, rounded to 1 decimal.
// =============================================================

const nf = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// "₹1,234.00"  (use symbol 'Rs. ' for places that cannot show the rupee sign, e.g. PDF fonts)
export const formatINR = (n, symbol = '\u20b9') => `${symbol}${nf.format(Number(n) || 0)}`;

const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

// entry = { price, mrp, text }  ->  { selling, mrp, save, pct, text, hasPrice }
// `mrp` is only returned when it is higher than the selling price (otherwise there is no saving to show).
export function priceInfo(entry) {
  const selling = num(entry?.price);
  const mrpRaw = num(entry?.mrp);
  const hasPrice = selling != null;
  const hasSaving = hasPrice && mrpRaw != null && mrpRaw > selling && selling >= 0;
  const save = hasSaving ? Math.round((mrpRaw - selling) * 100) / 100 : 0;
  const pct = hasSaving ? Math.round(((mrpRaw - selling) / mrpRaw) * 1000) / 10 : 0;
  return { selling, mrp: hasSaving ? mrpRaw : (hasPrice ? null : mrpRaw), save, pct, hasSaving, hasPrice, text: entry?.text || '' };
}

export const savingText = (info, symbol = '\u20b9') => (info?.hasSaving ? `Save ${formatINR(info.save, symbol)} (${info.pct.toFixed(1)}%)` : '');

// Totals for a list of { qty, info } lines.
export function cartTotals(lines) {
  let selling = 0; let mrp = 0;
  lines.forEach(({ qty, info }) => {
    if (!info?.hasPrice) return;
    selling += info.selling * qty;
    mrp += (info.hasSaving ? info.mrp : info.selling) * qty;
  });
  const save = Math.round((mrp - selling) * 100) / 100;
  const pct = mrp > 0 && save > 0 ? Math.round((save / mrp) * 1000) / 10 : 0;
  return { selling: Math.round(selling * 100) / 100, mrp: Math.round(mrp * 100) / 100, save, pct, hasSaving: save > 0 };
}
