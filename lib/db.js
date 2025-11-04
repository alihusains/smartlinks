import { sql } from "@vercel/postgres";

/**
 * Ensure tables exist. Safe to call on every request.
 * - links(slug TEXT PRIMARY KEY, payload JSONB, created_at timestamptz)
 * - clicks(id serial, created_at timestamptz, slug text, platform text, user_agent text, ip text, referer text, utm jsonb)
 */
export async function ensureSchema() {
  await sql`CREATE TABLE IF NOT EXISTS links (
    slug text PRIMARY KEY,
    payload jsonb,
    created_at timestamptz default now()
  )`;

  await sql`CREATE TABLE IF NOT EXISTS clicks (
    id serial PRIMARY KEY,
    created_at timestamptz default now(),
    slug text,
    platform text,
    user_agent text,
    ip text,
    referer text,
    utm jsonb
  )`;
}

/**
 * Save link (insert or update).
 */
export async function saveLink(slug, payload) {
  await ensureSchema();
  await sql`
    INSERT INTO links (slug, payload)
    VALUES (${slug}, ${JSON.stringify(payload)})
    ON CONFLICT (slug) DO UPDATE SET payload = EXCLUDED.payload, created_at = now()
  `;
}

/**
 * Fetch link payload by slug
 */
export async function getLink(slug) {
  await ensureSchema();
  const r = await sql`SELECT payload FROM links WHERE slug = ${slug} LIMIT 1`;
  if (!r || r.rowCount === 0) return null;
  return r.rows[0].payload;
}

/**
 * Log a click row
 */
export async function logClick(obj) {
  await ensureSchema();
  const { slug, platform, user_agent, ip, referer, utm } = obj;
  await sql`
    INSERT INTO clicks (slug, platform, user_agent, ip, referer, utm)
    VALUES (${slug}, ${platform}, ${user_agent}, ${ip}, ${referer}, ${JSON.stringify(utm || {})})
  `;
}

/**
 * Admin queries
 */
export async function listLinks(limit = 200) {
  await ensureSchema();
  const r = await sql`SELECT slug, payload, created_at FROM links ORDER BY created_at DESC LIMIT ${limit}`;
  return r.rows;
}

export async function deleteLink(slug) {
  await ensureSchema();
  await sql`DELETE FROM links WHERE slug = ${slug}`;
}

export async function recentClicks(limit = 200) {
  await ensureSchema();
  const r = await sql`SELECT * FROM clicks ORDER BY created_at DESC LIMIT ${limit}`;
  return r.rows;
}

export async function clickCountsBySlug(limit = 100) {
  await ensureSchema();
  const r = await sql`SELECT slug, count(*) as cnt FROM clicks GROUP BY slug ORDER BY cnt DESC LIMIT ${limit}`;
  return r.rows;
}
