import { NextResponse } from 'next/server';
import { searchSuggestions } from '@/lib/catalog';

// GET /api/search?q=term  ->  { total, products[], categories[], brands[] }
// Powers the live suggestion dropdown in the header / hero search bars.
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').slice(0, 100);
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '6', 10) || 6, 1), 20);
    const data = await searchSuggestions(q, limit);
    return NextResponse.json({ q, ...data });
  } catch (err) {
    console.error('[api/search]', err);
    return NextResponse.json({ error: 'Search failed', products: [], categories: [], brands: [], total: 0 }, { status: 500 });
  }
}
