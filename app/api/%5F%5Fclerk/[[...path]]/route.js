import { clerkFrontendApiProxy } from '@clerk/nextjs/server';

export const dynamic = 'force-dynamic';

// Clerk's own relay (headers, cookies, redirects). Keys are passed per request: there is no NEXT_PUBLIC_ key.
async function relay(req) {
  const publishableKey = process.env.CLERK_PUBLISHABLE_KEY || '';
  if (!publishableKey.startsWith('pk_live_') || process.env.CLERK_DISABLE_PROXY === '1') return new Response(null, { status: 404 });
  return clerkFrontendApiProxy(req, { proxyPath: '/api/__clerk', publishableKey,
    secretKey: process.env.CLERK_SECRET_KEY });
}

export const GET = relay, POST = relay, PUT = relay, PATCH = relay, DELETE = relay;
