# SmartLink (Vercel) — Self-hosted short-link + redirect + analytics

This project is a ready-to-deploy Next.js app for Vercel that provides:

- Builder UI for creating smart links (all major app stores + web)
- Short slugs stored in Vercel Postgres
- Server-side redirects (`/s/<slug>`) that detect device and redirect
- Click analytics (stored in `clicks` table)
- Rate limiting and admin-protected endpoints
- Admin UI at `/admin` to manage slugs and view click stats

## Quick start — 5 minutes

1. Create a new GitHub repository and push these files (or download the ZIP from this package).
2. Import the repository into Vercel:
   - Vercel → New Project → Import Git Repository → select repo → Deploy
3. Add Vercel Postgres to the project:
   - In your Vercel project dashboard → Storage → Add Postgres database.
   - Vercel will provision the DB and inject connection variables automatically.
4. Set environment variable `VERCEL_ADMIN_KEY` in Vercel:
   - Project → Settings → Environment Variables → add `VERCEL_ADMIN_KEY` with a secret value.
5. Deploy (Vercel will auto-deploy after import). Open:
   - `https://<your-project>.vercel.app/` — builder UI
   - `https://<your-project>.vercel.app/admin` — admin UI

## Usage

### Create a self-contained link (no DB)
- Fill store URLs and click "Generate Self-contained".
- Share the generated `/#/r/<payload>` link — it contains the payload client-side.

### Create a short slug (persistent)
- Fill stores and optional slug, click "Save to Slug".
- If slug exists, only admin (with `VERCEL_ADMIN_KEY`) can overwrite.
- Share `https://<your-project>/s/<slug>` — server redirects and logs clicks.

## Admin
- Visit `/admin` and enter the admin key you set in Vercel.
- Manage slugs, edit payloads, delete slugs, and view click stats.

## Notes
- The app includes a simple in-memory rate limiter for `POST /api/save`.
- Database schema is created automatically at runtime.
- For heavy scale, consider adding distributed rate-limiting and stronger auth.

