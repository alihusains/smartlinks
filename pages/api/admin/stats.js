import { recentClicks, clickCountsBySlug } from '../../../lib/db';

export default async function handler(req, res) {
  const adminKey = process.env.VERCEL_ADMIN_KEY;
  const provided = (req.headers['x-admin-key'] || '').toString();
  if (!adminKey || provided !== adminKey) return res.status(403).json({ ok: false, error: 'forbidden' });

  try {
    const clicks = await recentClicks(200);
    const counts = await clickCountsBySlug(200);
    return res.status(200).json({ ok: true, clicks, counts });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ ok: false, error: err.message || 'error' });
  }
}
