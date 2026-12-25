export const dynamic = 'force-dynamic';

export function GET() { // the publishable key is public
  const key = process.env.CLERK_PUBLISHABLE_KEY || '';
  return Response.json({ enabled: Boolean(key && process.env.CLERK_SECRET_KEY), publishable_key: key,
    proxy_url: key.startsWith('pk_live_') && process.env.CLERK_DISABLE_PROXY !== '1' ? '/api/__clerk' : '' });
}
