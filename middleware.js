import { NextResponse } from 'next/server';
import { clerkMiddleware } from '@clerk/nextjs/server';

const clerk = clerkMiddleware(async () => {}, (req) => {
  const publishableKey = process.env.CLERK_PUBLISHABLE_KEY;
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(',')[0].trim();
  const useProxy = publishableKey.startsWith('pk_live_') && process.env.CLERK_DISABLE_PROXY !== '1';
  // No secretKey here: passing one makes Clerk require CLERK_ENCRYPTION_KEY. It reads CLERK_SECRET_KEY itself.
  return { publishableKey, proxyUrl: useProxy ? `https://${host}/api/__clerk` : undefined };
});

export default function middleware(req, event) {
  // Inert until Clerk keys exist; the relay below must not pass through Clerk.
  if (!process.env.CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY
      || req.nextUrl.pathname.startsWith('/api/__clerk')) return NextResponse.next();
  return clerk(req, event);
}

export const config = {
  runtime: 'nodejs', // reads the keys from the server's environment per request
  matcher: ['/((?!_next|studio|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
            '/(api|trpc)(.*)'],
};
