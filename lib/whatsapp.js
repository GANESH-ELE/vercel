// =============================================================
// WHATSAPP HELPERS
// -------------------------------------------------------------
// Builds wa.me deep links with correctly URL-encoded messages.
// No API key required — opens the customer's WhatsApp app.
// All links go to config.whatsappNumber (917619373606).
// =============================================================

import config from './config';

// Public site address used for product links inside WhatsApp messages.
// Set NEXT_PUBLIC_SITE_URL (e.g. https://sriganeshelectricals.in) on your host.
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_BASE_URL || '').replace(/\/$/, '');

export function buildWhatsAppUrl(message, number) {
  const to = (number || config.whatsappNumber || '').replace(/[^0-9]/g, '');
  return `https://wa.me/${to}?text=${encodeURIComponent(message || '')}`;
}

export function productPageUrl(product) {
  return SITE && product?.slug ? `${SITE}/products/${product.slug}` : '';
}

export function productEnquiryMessage(product) {
  const details = [
    `*${product.name}*`,
    product.brandName ? `Brand: ${product.brandName}` : '',
    product.sku ? `SKU: ${product.sku}` : '',
    product.productCode ? `Code: ${product.productCode}` : '',
    productPageUrl(product),
  ].filter(Boolean);
  return [
    `Hello ${config.businessName}, I'm interested in this product:`,
    '',
    ...details,
    '',
    'Please share the price and availability.',
  ].join('\n');
}

export function productEnquiryUrl(product) {
  return buildWhatsAppUrl(productEnquiryMessage(product));
}

export function compareEnquiryUrl(products = []) {
  const lines = [
    `Hello ${config.businessName}, I'm comparing these products. Please share price and availability:`,
    '',
    ...products.map((p, i) => `${i + 1}. ${p.name}${p.sku ? ` (SKU ${p.sku})` : ''}`),
  ];
  return buildWhatsAppUrl(lines.join('\n'));
}

export function generalEnquiryUrl() {
  return buildWhatsAppUrl(
    `Hello ${config.businessName}, I would like some help choosing products. Please assist.`
  );
}

export function quoteMessage({ name, phone, product, sku, quantity, message }) {
  const lines = [
    `Hello ${config.businessName}, I would like to request a quote.`,
    name ? `Name: ${name}` : '',
    phone ? `Phone: ${phone}` : '',
    product ? `Product: ${product}` : '',
    sku ? `SKU: ${sku}` : '',
    quantity ? `Quantity: ${quantity}` : '',
    message ? `Message: ${message}` : '',
  ].filter(Boolean);
  return lines.join('\n');
}

export function quoteUrl(values) {
  return buildWhatsAppUrl(quoteMessage(values));
}

// Full quotation for an approved customer: every item with quantity, MRP, selling price and savings.
// Opens WhatsApp to the shop number (wa.me/917619373606). Format: \u20b91,234.00 and Save \u20b9X (Y%).
export function quotationMessage(lines = [], { customer = '', totals = null } = {}) {
  const money = (n) => `\u20b9${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;
  const out = [
    `Hello ${config.businessName}, please send me a quotation for:`,
    customer ? `Customer: ${customer}` : '',
    '',
    ...lines.map((l, i) => {
      const head = `${i + 1}. ${l.name}${l.brandName ? ` (${l.brandName})` : ''}${l.sku ? ` [SKU ${l.sku}]` : ''}`;
      if (l.unit == null) return `${head}\n    Qty: ${l.qty}`;
      const mrp = l.mrp != null ? `MRP ${money(l.mrp)}, ` : '';
      const save = l.info?.hasSaving ? `, Save ${money(l.info.save)} (${l.info.pct.toFixed(1)}%)` : '';
      return `${head}\n    Qty: ${l.qty} x ${mrp}Price ${money(l.unit)}${save} = ${money(l.unit * l.qty)}`;
    }),
    '',
    totals?.hasSaving ? `Total MRP: ${money(totals.mrp)}` : '',
    totals?.hasSaving ? `You save: ${money(totals.save)} (${totals.pct.toFixed(1)}%)` : '',
    totals?.selling ? `Estimated total: ${money(totals.selling)}` : '',
    'Please confirm availability, taxes and delivery.',
  ];
  return out.filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n').trim();
}

export function quotationUrl(lines, opts) {
  return buildWhatsAppUrl(quotationMessage(lines, opts));
}
