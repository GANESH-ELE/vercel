// Server-only helpers for the signed-in Clerk user. Never import from a "use client" file.
import { auth, currentUser as clerkUser } from '@clerk/nextjs/server';

export function isAuthConfigured() {
  return !!(process.env.CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
}

// From Clerk's __session cookie or `Authorization: Bearer <getToken()>`. No Clerk API call.
export async function getUser() {
  if (!isAuthConfigured()) return null; // before keys exist the middleware is off
  const { userId, sessionId, sessionClaims } = await auth();
  return userId ? { id: userId, session_id: sessionId, claims: sessionClaims } : null;
}

// { id, email, name }: one Clerk API call, so use it only where email or name is needed.
export async function currentUser() {
  const user = await getUser();
  if (!user) return null;
  const u = await clerkUser();
  return { id: user.id, email: u?.primaryEmailAddress?.emailAddress || '', name: u?.fullName || u?.firstName || '' };
}
