/**
 * Vercel Cron Job giornaliero per mantenere attivo Supabase Free tier.
 */
export default async function handler(_req, res) {
  const rawUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const key = (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim();

  if (!rawUrl || !key) {
    return res.status(503).json({ ok: false, error: 'Missing Supabase env vars.' });
  }

  const baseUrl = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
  const endpoint = `${baseUrl}/rest/v1/rooms?select=id&limit=1`;

  try {
    const upstream = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    });
    if (!upstream.ok) {
      return res.status(upstream.status).json({ ok: false, status: upstream.status });
    }
    return res.status(200).json({ ok: true, timestamp: new Date().toISOString() });
  } catch {
    return res.status(502).json({ ok: false, error: 'Network error reaching Supabase.' });
  }
}
