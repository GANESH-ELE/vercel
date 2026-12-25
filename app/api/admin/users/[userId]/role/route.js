import { requireRole, ROLES, RANK, IN_ENV, effectiveRole } from '@/lib/roles';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

// PATCH /api/admin/users/:userId/role  body { role } (admins only)
export async function PATCH(request, { params }) {
  const { member, response } = await requireRole('admin');
  if (response) return response;
  const { userId } = await params;
  let body = {};
  try { body = await request.json(); } catch { /* empty */ }
  const role = String(body?.role || '');
  if (!ROLES.includes(role) || RANK[role] > RANK[member.role]) {
    return Response.json({ error: 'Not allowed' }, { status: 403 });
  }
  const db = await getDb();
  const users = db.collection('users');
  const target = await users.findOne({ user_id: userId, ...IN_ENV }, { projection: { _id: 0 } });
  if (!target) return Response.json({ error: 'Not found' }, { status: 404 });
  if (effectiveRole(target.role) === 'admin' && role !== 'admin'
      && (await users.countDocuments({ role: 'admin', ...IN_ENV })) <= 1) {
    return Response.json({ error: 'Keep at least one admin' }, { status: 409 });
  }
  await users.updateOne({ user_id: userId }, { $set: { role, role_updated_at: new Date().toISOString(), role_updated_by: member.user_id } });
  return Response.json({ user_id: userId, role });
}
