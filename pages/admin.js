import Head from "next/head";
import { useEffect, useState } from "react";

/**
 * Admin UI
 * - Stores admin key in localStorage at "sl_admin_key"
 * - Uses header x-admin-key for protected endpoints
 * - Endpoints:
 *    GET  /api/admin/list    -> { ok:true, rows: [...] }
 *    GET  /api/admin/stats   -> { ok:true, clicks: [...], counts: [...] }
 *    POST /api/admin/delete  -> { ok:true } (body { slug })
 *    POST /api/admin/update  -> { ok:true } (body { slug, payload })
 *
 * Make sure VERCEL_ADMIN_KEY is set in the project environment.
 */

function getStoredKey() {
  try { return localStorage.getItem("sl_admin_key") || ""; } catch (e) { return ""; }
}
function setStoredKey(v) {
  try { localStorage.setItem("sl_admin_key", v || ""); } catch (e) {}
}

export default function AdminPage() {
  const [adminKey, setAdminKey] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [links, setLinks] = useState([]);
  const [counts, setCounts] = useState([]);
  const [clicks, setClicks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [editingSlug, setEditingSlug] = useState(null); // slug being edited
  const [editingPayloadText, setEditingPayloadText] = useState("");

  useEffect(() => {
    const key = getStoredKey();
    if (key) {
      setAdminKey(key);
      verifyAndLoad(key);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function verifyAndLoad(key) {
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/list", {
        headers: { "x-admin-key": key }
      });
      const j = await res.json();
      if (!j.ok) {
        setMsg("Invalid key or forbidden.");
        setAuthenticated(false);
        setStoredKey("");
        setLoading(false);
        return;
      }
      setLinks(j.rows || []);
      setAuthenticated(true);
      setStoredKey(key);
      // load stats
      await loadStats(key);
    } catch (err) {
      console.error(err);
      setMsg("Network error.");
      setAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }

  async function loadStats(key = adminKey) {
    try {
      const res = await fetch("/api/admin/stats", { headers: { "x-admin-key": key } });
      const j = await res.json();
      if (!j.ok) { setMsg("Could not fetch stats."); return; }
      setCounts(j.counts || []);
      setClicks(j.clicks || []);
    } catch (err) {
    console.error(err);
      setMsg("Stats load error.");
    }
  }

  async function onLogin(e) {
    e?.preventDefault?.();
    if (!adminKey) { setMsg("Enter the admin key."); return; }
    await verifyAndLoad(adminKey);
  }

  function onLogout() {
    setStoredKey("");
    setAdminKey("");
    setAuthenticated(false);
    setLinks([]);
    setCounts([]);
    setClicks([]);
    setMsg("Logged out.");
  }

  async function onDelete(slug) {
    if (!confirm(`Delete slug "${slug}"? This cannot be undone.`)) return;
    setMsg("");
    try {
      const res = await fetch("/api/admin/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
        body: JSON.stringify({ slug })
      });
      const j = await res.json();
      if (!j.ok) return setMsg("Delete failed: " + (j.error || "unknown"));
      setMsg(`Deleted ${slug}`);
      // refresh list & stats
      await verifyAndLoad(adminKey);
    } catch (err) {
      console.error(err);
      setMsg("Delete network error.");
    }
  }

  function startEdit(row) {
    setEditingSlug(row.slug);
    try {
      setEditingPayloadText(JSON.stringify(row.payload || {}, null, 2));
    } catch (e) {
      setEditingPayloadText("{}");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveEdit() {
    if (!editingSlug) return;
    let parsed;
    try {
      parsed = JSON.parse(editingPayloadText);
    } catch (e) {
      setMsg("Payload JSON invalid: " + e.message);
      return;
    }
    setMsg("");
    try {
      const res = await fetch("/api/admin/update", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
        body: JSON.stringify({ slug: editingSlug, payload: parsed })
      });
      const j = await res.json();
      if (!j.ok) return setMsg("Update failed: " + (j.error || "unknown"));
      setMsg("Updated.");
      setEditingSlug(null);
      setEditingPayloadText("");
      await verifyAndLoad(adminKey);
    } catch (err) {
      console.error(err);
      setMsg("Update network error.");
    }
  }

  return (
    <>
      <Head>
        <title>SmartLink Admin</title>
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet" />
      </Head>

      <div className="container py-4">
        <div className="card mx-auto" style={{ maxWidth: 1100 }}>
          <div className="card-body">
            <h4 className="mb-2">SmartLink — Admin</h4>

            {!authenticated && (
              <form className="mb-3" onSubmit={onLogin}>
                <div className="mb-2">
                  <label className="form-label">Admin key</label>
                  <input
                    className="form-control"
                    value={adminKey}
                    onChange={(e) => setAdminKey(e.target.value)}
                    placeholder="Paste VERCEL_ADMIN_KEY here"
                    autoComplete="off"
                  />
                </div>
                <div className="d-flex gap-2">
                  <button className="btn btn-primary" onClick={onLogin} disabled={loading}>Log in</button>
                  <button className="btn btn-outline-secondary" onClick={() => { setAdminKey(""); setStoredKey(""); }}>Clear</button>
                </div>
                <div className="mt-2 text-danger">{msg}</div>
              </form>
            )}

            {authenticated && (
              <>
                <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
                  <div>
                    <strong>Connected</strong>
                    <div className="small text-muted">You are authenticated as admin. Use the controls below to manage slugs and view analytics.</div>
                  </div>
                  <div className="text-end">
                    <button className="btn btn-outline-danger btn-sm" onClick={onLogout}>Log out</button>
                    <div className="small text-muted mt-2">Admin key stored locally in your browser only.</div>
                  </div>
                </div>

                {/* Edit box */}
                {editingSlug && (
                  <div className="mb-3">
                    <h6>Editing: <span className="badge bg-secondary">{editingSlug}</span></h6>
                    <textarea className="form-control" rows={10} value={editingPayloadText} onChange={(e) => setEditingPayloadText(e.target.value)} />
                    <div className="d-flex gap-2 mt-2">
                      <button className="btn btn-success" onClick={saveEdit}>Save</button>
                      <button className="btn btn-outline-secondary" onClick={() => { setEditingSlug(null); setEditingPayloadText(""); }}>Cancel</button>
                    </div>
                    <div className="mt-2 hint small text-muted">Edit the JSON payload for this slug (stores, utms, analytics, etc.).</div>
                  </div>
                )}

                <div className="row">
                  <div className="col-md-7">
                    <h6>Slugs</h6>
                    <div className="table-responsive" style={{ maxHeight: 420, overflow: "auto" }}>
                      <table className="table table-sm">
                        <thead>
                          <tr>
                            <th>Slug</th>
                            <th>Preview</th>
                            <th>Created</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {links.length === 0 && <tr><td colSpan={4} className="text-muted">No slugs</td></tr>}
                          {links.map((r) => (
                            <tr key={r.slug}>
                              <td style={{ fontFamily: "monospace" }}>{r.slug}</td>
                              <td>
                                <a className="btn btn-sm btn-outline-primary" href={`/s/${encodeURIComponent(r.slug)}`} target="_blank" rel="noreferrer">Open</a>
                                {" "}
                                <a className="btn btn-sm btn-outline-secondary" href={`/#/r/${btoa(unescape(encodeURIComponent(JSON.stringify(r.payload)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}`} target="_blank" rel="noreferrer">Preview (hash)</a>
                              </td>
                              <td><small className="text-muted">{new Date(r.created_at).toLocaleString()}</small></td>
                              <td>
                                <button className="btn btn-sm btn-outline-success me-1" onClick={() => startEdit(r)}>Edit</button>
                                <button className="btn btn-sm btn-outline-danger" onClick={() => onDelete(r.slug)}>Delete</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="col-md-5">
                    <h6>Stats</h6>

                    <div className="mb-3">
                      <div className="card p-2">
                        <div className="small text-muted">Top clicked slugs</div>
                        {counts.length === 0 && <div className="text-muted small">No clicks yet</div>}
                        {counts.map(c => (
                          <div key={c.slug} className="d-flex justify-content-between">
                            <div style={{ fontFamily: "monospace" }}>{c.slug}</div>
                            <div><span className="badge bg-primary">{c.cnt}</span></div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="small text-muted">Recent clicks</div>
                      <div style={{ maxHeight: 300, overflow: "auto" }} className="border p-2 bg-light">
                        {clicks.length === 0 && <div className="text-muted small">No clicks</div>}
                        {clicks.map(c => (
                          <div key={c.id} className="mb-2">
                            <div style={{ fontFamily: "monospace" }}>{new Date(c.created_at).toLocaleString()}</div>
                            <div className="small">{c.slug} • {c.platform} • {c.ip}</div>
                            <div className="small text-muted">{(c.referer || '').slice(0,120)}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-3">
                      <button className="btn btn-sm btn-outline-primary me-2" onClick={() => loadStats(adminKey)}>Refresh stats</button>
                      <button className="btn btn-sm btn-outline-secondary" onClick={() => { navigator.clipboard.writeText(JSON.stringify({counts, clicks}, null, 2)); alert('Copied stats JSON'); }}>Copy JSON</button>
                    </div>

                  </div>
                </div>

                <div className="mt-3 text-success">{msg}</div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
