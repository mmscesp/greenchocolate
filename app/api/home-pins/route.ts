import { NextResponse } from 'next/server';
import { HUB_CITY_SLUG } from '@/lib/directory/hubs';
import { getHomeMapPins } from '@/lib/directory/home-pins';
import { PUBLIC_DATA_REVALIDATE_SECONDS } from '@/lib/data-cache';

/**
 * Pins for the homepage hero map. Fetched by HomeMapPreview only when the live map loads (desktop,
 * after idle), so the ~70 KB of pin data is not embedded in every visitor's homepage HTML.
 */
export async function GET() {
  try {
    const pins = await getHomeMapPins(HUB_CITY_SLUG);
    return NextResponse.json(pins, {
      headers: {
        'Cache-Control': `public, max-age=300, s-maxage=${PUBLIC_DATA_REVALIDATE_SECONDS}, stale-while-revalidate=86400`,
      },
    });
  } catch (error) {
    console.error('home-pins error:', error);
    return NextResponse.json([], { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
