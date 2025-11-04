import { getLink, ensureSchema } from '../../lib/db';

export default async function handler(req, res) {
  const slug = req.query.slug;
  if (!slug) return res.status(400).json({ ok: false, error: 'missing slug' });

  try {
    await ensureSchema();
    const payload = await getLink(slug);
    if (!payload) return res.status(404).json({ ok: false, error: 'not_found' });
    return res.status(200).json({ ok: true, payload });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ ok: false, error: err.message || 'error' });
  }
}
