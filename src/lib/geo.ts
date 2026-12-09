import { db } from './db';
import { env } from './env';

/**
 * City -> map position, for the globe. Uses OpenStreetMap's free Nominatim service, at most one
 * request per second as its rules ask, and remembers every answer in the geocache table.
 * At a few hundred sellers this should move to a paid geocoder (Nominatim forbids heavy use).
 */
let lastCall = 0;

export async function geocode(city: string, country: string): Promise<[number, number] | null> {
  const q = [city, country].map((s) => s.trim()).filter(Boolean).join(', ').toLowerCase();
  if (!q) return null;
  const hit = await db().from('geocache').select('lat,lng').eq('q', q).maybeSingle();
  if (hit.data) return hit.data.lat == null ? null : [hit.data.lat, hit.data.lng];
  const wait = lastCall + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
  let v: [number, number] | null = null;
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`, {
      headers: { 'User-Agent': `AL-Dashboard/0.1 (${env.appUrl})`, 'Accept-Language': 'en' },
    });
    if (!r.ok) return null; // try again on a later sync
    const j = await r.json();
    if (j[0]) v = [Math.round(+j[0].lat * 100) / 100, Math.round(+j[0].lon * 100) / 100];
  } catch {
    return null;
  }
  await db().from('geocache').upsert({ q, lat: v ? v[0] : null, lng: v ? v[1] : null });
  return v;
}
