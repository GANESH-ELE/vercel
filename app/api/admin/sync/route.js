import { requireRole } from '@/lib/roles';
import { syncCatalogFromSheet } from '@/lib/sheet-catalog';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

// POST /api/admin/sync -> runs the Google Sheet sync now (admins only).
export async function POST() {
  const { member, response } = await requireRole('admin');
  if (response) return response;
  const result = await syncCatalogFromSheet({ trigger: 'manual', by: member.email || member.user_id });
  return Response.json(result, { status: result.ok ? 200 : 502, headers: { 'Cache-Control': 'no-store' } });
}
