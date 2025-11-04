import { saveLink, ensureSchema, getLink } from '../../lib/db';
import { checkRate } from '../../lib/rateLimiter';

const ADMIN_HEADER = 'x-admin-key';

export default async function handler(req, res) {
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  const clientIp = ip.split(',')[0].trim();

  // simple rate limit: 60 reqs/min per IP for save
  const rl = checkRate(clientIp, { tokens: 60, interval: 60_000 });
  if (!rl.ok) return res.status(429).json({ ok: false, error: 'rate_limited' });

  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method' });

  const body = req.body || {};
  const { slug, payload } = body;
  if (!payload || typeof payload !== 'object') return res.status(400).json({ ok: false, error: 'invalid payload' });

  const finalSlug = (slug && String(slug).trim()) || ('link-' + Date.now());

  try {
    await ensureSchema();

    // If slug exists and no admin header -> do not overwrite (prevents others from hijacking)
    const existing = await getLink(finalSlug);
    const adminKey = process.env.VERCEL_ADMIN_KEY;
    const provided = (req.headers[ADMIN_HEADER] || '').toString();

    if (existing && existing !== null) {
      // only allow update if admin key provided and matches
      if (!adminKey || provided !== adminKey) {
        return res.status(403).json({ ok: false, error: 'slug_exists' });
      }
    }

    await saveLink(finalSlug, payload);
    return res.status(200).json({ ok: true, slug: finalSlug });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ ok: false, error: err.message || 'db_error' });
  }
}
