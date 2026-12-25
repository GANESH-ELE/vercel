import { requireRole, ROLES, RANK, IN_ENV, effectiveRole } from '@/lib/roles';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

// GET /api/admin/users -> { roles, users } (admins only)
export async function GET() {
  const { member, response } = await requireRole('admin');
  if (response) return response;
  const db = await getDb();
  const people = await db.collection('users').find(IN_ENV, { projection: { _id: 0 } }).sort({ created_at: -1 }).limit(1000).toArray();
  return Response.json({
    roles: ROLES.filter((r) => RANK[r] <= RANK[member.role]),
    me: member.user_id,
    users: people.map((p) => ({ user_id: p.user_id, email: p.email || '', name: p.name || '', created_at: p.created_at || null, role: effectiveRole(p.role) })),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
