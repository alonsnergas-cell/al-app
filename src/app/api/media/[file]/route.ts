import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse, type NextRequest } from 'next/server';
import { currentUserId } from '@/lib/session';
import { db } from '@/lib/db';

/**
 * Month-movie songs of the original A&L dashboard. They are commercial songs, so they are played
 * only for the site owner's own account, never for other sellers:
 * the first account ever created, or an email listed in the MUSIC_EMAILS setting (comma-separated).
 * Other sellers get 404 and the movie plays without music.
 */
const FILE = /^AL_soundtrack(_[a-z]+)?\.mp3$/;

async function allowed(uid: string): Promise<boolean> {
  const me = (await db().from('users').select('email').eq('id', uid).maybeSingle()).data;
  if (!me) return false;
  const list = (process.env.MUSIC_EMAILS || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
  if (list.includes(me.email.toLowerCase())) return true;
  const first = (await db().from('users').select('id').order('created_at', { ascending: true }).limit(1).maybeSingle()).data;
  return first?.id === uid;
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const uid = await currentUserId();
  if (!FILE.test(file) || !uid || !(await allowed(uid))) return new NextResponse('Not found', { status: 404 });
  let buf: Buffer;
  try { buf = await readFile(path.join(process.cwd(), 'private-media', file)); } catch { return new NextResponse('Not found', { status: 404 }); }
  const head = { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=86400' };
  // iPhone Safari only plays audio served in byte ranges.
  const m = (req.headers.get('range') || '').match(/^bytes=(\d*)-(\d*)$/);
  if (m) {
    let start = m[1] ? +m[1] : buf.length - +m[2], end = m[1] && m[2] ? +m[2] : buf.length - 1;
    if (!m[1]) end = buf.length - 1;
    start = Math.max(0, start); end = Math.min(end, buf.length - 1);
    if (start > end) return new NextResponse(null, { status: 416, headers: { 'Content-Range': `bytes */${buf.length}` } });
    return new NextResponse(new Uint8Array(buf.subarray(start, end + 1)), {
      status: 206, headers: { ...head, 'Content-Range': `bytes ${start}-${end}/${buf.length}`, 'Content-Length': String(end - start + 1) },
    });
  }
  return new NextResponse(new Uint8Array(buf), { headers: { ...head, 'Content-Length': String(buf.length) } });
}
