import { syncCatalogFromSheet } from '@/lib/sheet-catalog';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

// GET /api/cron/sync-catalog -> called once a day by Vercel Cron (vercel.json).
// Vercel sends `Authorization: Bearer ${CRON_SECRET}`; anything else is rejected.
export async function GET(request) {
  const expected = process.env.CRON_SECRET;
  if (!expected || request.headers.get('authorization') !== `Bearer ${expected}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  const result = await syncCatalogFromSheet({ trigger: 'cron' });
  return Response.json(result, { status: result.ok ? 200 : 502 });
}
