/** Server settings, read from environment variables (see .env.example). */
function need(name: string): string {
  // Values pasted into Vercel sometimes carry spaces, line breaks or quotes around them.
  const v = (process.env[name] || '').trim().replace(/^["']|["']$/g, '').trim();
  if (!v) throw new Error(`Missing setting ${name}. Add it in Vercel > Settings > Environment Variables.`);
  return v;
}

export const env = {
  get appUrl() { return need('APP_URL').replace(/\/$/, ''); },
  get googleId() { return need('GOOGLE_CLIENT_ID'); },
  get googleSecret() { return need('GOOGLE_CLIENT_SECRET'); },
  get supabaseUrl() { return need('SUPABASE_URL'); },
  get supabaseKey() { return need('SUPABASE_SERVICE_ROLE_KEY'); },
  get sessionSecret() { return need('SESSION_SECRET'); },
  get encryptionKey() { return need('ENCRYPTION_KEY'); },
  get cronSecret() { return need('CRON_SECRET'); },
};
