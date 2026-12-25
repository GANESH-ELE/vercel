import { requireRole } from '@/lib/roles';
import { getSyncStatus, isCatalogSheetConfigured, getCatalogTabs } from '@/lib/sheet-catalog';
import { getCatalogSource } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

// GET /api/admin/status -> sync status + configuration flags (no secrets).
export async function GET() {
  const { response } = await requireRole('admin');
  if (response) return response;
  try {
    const [status, source] = await Promise.all([getSyncStatus(), getCatalogSource()]);
    return Response.json({
      source,
      sheetConfigured: isCatalogSheetConfigured(),
      cronConfigured: !!process.env.CRON_SECRET,
      tabs: getCatalogTabs(),
      status: status || null,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[api/admin/status]', err?.message || err);
    return Response.json({ error: 'Status unavailable' }, { status: 503 });
  }
}
