import { listLinks } from '../../../lib/db';

export default async function handler(req, res) {
  const adminKey = process.env.VERCEL_ADMIN_KEY;
  const provided = (req.headers['x-admin-key'] || '').toString();
  if (!adminKey || provided !== adminKey) return res.status(403).json({ ok: false, error: 'forbidden' });

  try {
    const rows = await listLinks(500);
    return res.status(200).json({ ok: true, rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ ok: false, error: err.message || 'error' });
  }
}
