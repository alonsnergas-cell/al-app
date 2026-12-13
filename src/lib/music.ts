import { db } from '@/lib/db';

/**
 * Month-movie songs are commercial songs, so they play only for the site owner's own account:
 * an email listed in the MUSIC_EMAILS setting (comma-separated), or the first account ever created.
 */
export async function musicAccess(uid: string): Promise<{ allowed: boolean; email?: string; why: string }> {
  const me = (await db().from('users').select('email').eq('id', uid).maybeSingle()).data;
  if (!me) return { allowed: false, why: 'account not found' };
  const list = (process.env.MUSIC_EMAILS || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
  if (list.includes(me.email.toLowerCase())) return { allowed: true, email: me.email, why: 'listed in MUSIC_EMAILS' };
  const first = (await db().from('users').select('id').order('created_at', { ascending: true }).limit(1).maybeSingle()).data;
  if (first?.id === uid) return { allowed: true, email: me.email, why: 'first account on the site' };
  return { allowed: false, email: me.email, why: 'not the first account and not in MUSIC_EMAILS' };
}
