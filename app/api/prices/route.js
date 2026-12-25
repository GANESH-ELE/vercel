import { requireRole, PRICE_ROLES } from '@/lib/roles';
import { readPrices } from '@/lib/sheet-catalog';

export const dynamic = 'force-dynamic';

// GET /api/prices -> { prices: { [slug]: { price, text } }, currency }
// Only approved customers and admins. Guests get 401, pending customers 403.
export async function GET() {
  const { member, response } = await requireRole(...PRICE_ROLES);
  if (response) return response;
  try {
    const prices = await readPrices();
    return Response.json({ prices, currency: 'INR', role: member.role }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (err) {
    console.error('[api/prices]', err?.message || err);
    return Response.json({ error: 'Prices are unavailable right now' }, { status: 503 });
  }
}
