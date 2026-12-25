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
