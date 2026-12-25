import { currentMember, canSeePrices, isAdmin } from '@/lib/roles';

export const dynamic = 'force-dynamic';

// GET /api/me -> who am I + what may I see. The UI uses it to show/hide;
// every protected route still decides on the server.
export async function GET() {
  try {
    const m = await currentMember();
    if (!m) return Response.json({ signedIn: false, role: null, canSeePrices: false, isAdmin: false });
    return Response.json({
      signedIn: true, role: m.role, email: m.email || '', name: m.name || '',
      canSeePrices: canSeePrices(m), isAdmin: isAdmin(m),
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (err) {
    console.error('[api/me]', err?.message || err);
    return Response.json({ signedIn: true, role: null, canSeePrices: false, isAdmin: false, error: 'Accounts are unavailable right now' }, { status: 503 });
  }
}
