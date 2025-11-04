import { saveLink } from '../../../lib/db';

export default async function handler(req, res) {
  const adminKey = process.env.VERCEL_ADMIN_KEY;
  const provided = (req.headers['x-admin-key'] || '').toString();
  if (!adminKey || provided !== adminKey) return res.status(403).json({ ok: false, error: 'forbidden' });

  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method' });
  const { slug, payload } = req.body || {};
  if (!slug || !payload) return res.status(400).json({ ok: false, error: 'missing' });

  try {
    await saveLink(slug, payload);
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ ok: false, error: err.message || 'error' });
  }
}
