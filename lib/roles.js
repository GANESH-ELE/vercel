// =============================================================
// ROLES (server-only)
// -------------------------------------------------------------
// admin    : sees prices, "Sync now", Users page (approves customers)
// approved : customer approved by an admin -> sees prices
// customer : default for every new sign-up -> no prices until approved
// Each person's role lives on their `users` doc in MongoDB (keyed by the
// Clerk user id), never in the token or Clerk metadata. ADMIN_EMAIL lists
// the first admins; it is applied once, on first sign-in, and only for an
// email address Clerk has verified.
// =============================================================

import { getDb } from './db';
import { getUser } from './auth';

// Highest first; keep `admin`.
export const ROLES = ['admin', 'approved', 'customer'];
export const DEFAULT_ROLE = 'customer';
export const RETIRED_ROLES = {}; // removed role -> replacement
export const RANK = Object.fromEntries(ROLES.map((r, i) => [r, ROLES.length - i]));
export const PRICE_ROLES = ['admin', 'approved'];

export const ENV = (process.env.CLERK_PUBLISHABLE_KEY || '').startsWith('pk_live_') ? 'live' : 'preview';
export const IN_ENV = { env: { $in: [ENV, null] } };

export function effectiveRole(role) {
  const r = RETIRED_ROLES[role] || role;
  return ROLES.includes(r) ? r : DEFAULT_ROLE;
}

export const canSeePrices = (member) => !!member && PRICE_ROLES.includes(member.role);
export const isAdmin = (member) => member?.role === 'admin';

// One Clerk lookup on first sign-in, never per request.
async function fetchClerkProfile(userId) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10000);
  try {
    const res = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${process.env.CLERK_SECRET_KEY}`, 'User-Agent': 'emergent-app' },
      signal: ctrl.signal,
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Clerk user lookup failed (${res.status})`);
    const u = await res.json();
    const admins = new Set((process.env.ADMIN_EMAIL || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean));
    const emails = u.email_addresses || [];
    const primary = emails.find((e) => e.id === u.primary_email_address_id) || emails[0];
    return {
      email: primary?.email_address || '',
      name: [u.first_name, u.last_name].filter(Boolean).join(' '),
      isAdminEmail: emails.some((e) => admins.has(String(e.email_address).toLowerCase()) && e?.verification?.status === 'verified'),
    };
  } finally {
    clearTimeout(t);
  }
}

let indexed = false;

// The signed-in member with an effective role, or null when signed out.
// Throws when the database is not configured (roles need it).
export async function currentMember() {
  const user = await getUser();
  if (!user?.id) return null;
  const db = await getDb();
  if (!db) throw new Error('Database not configured');
  const users = db.collection('users');
  if (!indexed) { await users.createIndex({ user_id: 1 }, { unique: true }); indexed = true; }

  const uid = user.id;
  let member = await users.findOne({ user_id: uid }, { projection: { _id: 0 } });
  if (!member || !member.role) {
    // First sign-in (or a user from before roles existed). Let Clerk errors fail this request; the next retries.
    const profile = await fetchClerkProfile(uid);
    const role = profile.isAdminEmail ? 'admin' : DEFAULT_ROLE;
    const now = new Date().toISOString();
    await users.updateOne({ user_id: uid, role: { $in: [null, ''] } }, { $set: { role } });
    try {
      member = await users.findOneAndUpdate(
        { user_id: uid },
        { $setOnInsert: { user_id: uid, role, created_at: now }, $set: { email: profile.email, name: profile.name } },
        { upsert: true, projection: { _id: 0 }, returnDocument: 'after' }
      );
    } catch (e) {
      if (e?.code !== 11000) throw e;
      member = await users.findOne({ user_id: uid }, { projection: { _id: 0 } });
    }
  }
  if (member.env !== ENV) {
    await users.updateOne({ user_id: uid }, { $set: { env: ENV } });
  }
  return { ...member, env: ENV, role: effectiveRole(member.role) };
}

// Route guard: returns { member } or { response } (401 / 403 / 503).
export async function requireRole(...roles) {
  let member;
  try {
    member = await currentMember();
  } catch (err) {
    console.error('[roles] member lookup failed:', err?.message || err);
    return { response: Response.json({ error: 'Accounts are unavailable right now' }, { status: 503 }) };
  }
  if (!member) return { response: Response.json({ error: 'Not signed in' }, { status: 401 }) };
  if (roles.length && !roles.includes(member.role)) {
    return { response: Response.json({ error: 'Not allowed' }, { status: 403 }) };
  }
  return { member };
}
