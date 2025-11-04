import Head from "next/head";
import React from "react";

export default function Home() {
  return (
    <>
      <Head>
        <title>Smart Link Builder</title>
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet" />
        <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.css" rel="stylesheet" />
      </Head>

      <main className="container py-4">
        <div className="card mx-auto" style={{ maxWidth: 980 }}>
          <div className="card-body">
            <h4>Smart Link Builder</h4>
            <p className="text-muted">Add store links, optional UTMs. Generate self-contained or short slug links.</p>

            <form id="builderForm" onSubmit={(e)=>e.preventDefault()}>
              <div className="mb-3">
                <label className="form-label">Slug (optional)</label>
                <input id="slug" className="form-control" placeholder="example-app" />
              </div>

              <h6>Store links</h6>
              <div className="row g-2">
                <div className="col-md-6"><input id="link-apple" className="form-control" placeholder="Apple App Store URL (iOS)" /></div>
                <div className="col-md-6"><input id="link-google" className="form-control" placeholder="Google Play Store URL (Android)" /></div>
                <div className="col-md-6"><input id="link-huawei" className="form-control" placeholder="Huawei AppGallery URL" /></div>
                <div className="col-md-6"><input id="link-samsung" className="form-control" placeholder="Samsung Galaxy Store URL" /></div>
                <div className="col-md-6"><input id="link-amazon" className="form-control" placeholder="Amazon Appstore URL" /></div>
                <div className="col-md-6"><input id="link-microsoft" className="form-control" placeholder="Microsoft Store URL (Windows)" /></div>
                <div className="col-md-6"><input id="link-apkpure" className="form-control" placeholder="APKPure / alt APK URL" /></div>
                <div className="col-md-6"><input id="link-web" className="form-control" placeholder="Website / Desktop fallback URL" /></div>
              </div>

              <hr />
              <h6>Optional UTM</h6>
              <div className="row g-2">
                <div className="col"><input id="utm_source" className="form-control" placeholder="utm_source" /></div>
                <div className="col"><input id="utm_medium" className="form-control" placeholder="utm_medium" /></div>
                <div className="col"><input id="utm_campaign" className="form-control" placeholder="utm_campaign" /></div>
              </div>

              <div className="d-flex gap-2 mt-3">
                <button id="btnSelf" className="btn btn-primary" type="button">Generate Self-contained</button>
                <button id="btnSaveSlug" className="btn btn-success" type="button">Save to Slug</button>
                <button id="btnOpenAdmin" className="btn btn-outline-secondary" type="button">Open Admin</button>
              </div>

              <div id="result" style={{ display: "none" }} className="mt-3">
                <h6>Generated URL</h6>
                <div id="finalUrl" style={{ wordBreak: 'break-all', fontFamily: 'monospace', background: '#0f172a', color: '#fff', padding: 10, borderRadius: 6 }}></div>
                <div className="mt-2">
                  <button id="copyBtn" className="btn btn-sm btn-light">Copy</button>
                  <button id="openBtn" className="btn btn-sm btn-outline-light">Open</button>
                </div>
              </div>
            </form>

            <hr />
            <div>
              <h6>Saved (local)</h6>
              <div id="savedList"></div>
            </div>

          </div>
        </div>
      </main>

      <script dangerouslySetInnerHTML={{__html: `
(function(){
  const UTM_KEYS=['utm_source','utm_medium','utm_campaign','utm_term','utm_content'];

  function el(id){ return document.getElementById(id); }
  function value(id){ return (el(id)&&el(id).value||'').trim(); }

  function collectPayload(){
    const stores = {
      apple: value('link-apple'),
      google: value('link-google'),
      huawei: value('link-huawei'),
      samsung: value('link-samsung'),
      amazon: value('link-amazon'),
      microsoft: value('link-microsoft'),
      apkpure: value('link-apkpure'),
      web: value('link-web')
    };
    const utms = {};
    UTM_KEYS.forEach(k=>{ const v = value(k); if(v) utms[k]=v; });
    const slug = value('slug');
    return { stores, utms, slug, created_at: new Date().toISOString() };
  }

  function atLeastOne(stores){ return Object.values(stores).some(Boolean); }

  function b64Encode(o){ return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }

  function showResult(url){
    el('result').style.display='block';
    el('finalUrl').textContent=url;
    el('copyBtn').onclick=()=>{ navigator.clipboard.writeText(url); alert('Copied'); };
    el('openBtn').onclick=()=>{ window.open(url,'_blank'); };
  }

  function saveLocal(name,payload){
    const s = JSON.parse(localStorage.getItem('sl_configs')||'{}');
    s[name] = payload;
    localStorage.setItem('sl_configs', JSON.stringify(s));
    renderSaved();
  }
  function renderSaved(){
    const s=JSON.parse(localStorage.getItem('sl_configs')||'{}');
    const out = el('savedList'); out.innerHTML='';
    Object.keys(s).forEach(k=>{
      const row = document.createElement('div'); row.className='d-flex gap-2 mb-2';
      const label = document.createElement('div'); label.style.fontFamily='monospace'; label.style.minWidth='200px'; label.textContent=k;
      const open = document.createElement('button'); open.className='btn btn-sm btn-outline-primary'; open.textContent='Open';
      open.onclick = ()=>{ const payload=s[k]; const enc=b64Encode(payload); window.open(location.origin + '/#/r/' + enc); };
      const short = document.createElement('button'); short.className='btn btn-sm btn-outline-success'; short.textContent='Open short';
      short.onclick = ()=>{ const payload=s[k]; const slug = payload.slug || k; window.open(location.origin + '/s/' + encodeURIComponent(slug)); };
      const del = document.createElement('button'); del.className='btn btn-sm btn-outline-danger'; del.textContent='Delete';
      del.onclick = ()=>{ if(confirm('Delete?')){ delete s[k]; localStorage.setItem('sl_configs', JSON.stringify(s)); renderSaved(); } };
      row.appendChild(label); row.appendChild(open); row.appendChild(short); row.appendChild(del); out.appendChild(row);
    });
  }
  renderSaved();

  document.getElementById('btnSelf').addEventListener('click', ()=>{
    const payload = collectPayload();
    if(!atLeastOne(payload.stores)){ alert('Add at least one store or web link'); return; }
    const name = payload.slug || ('link-'+Date.now());
    saveLocal(name,payload);
    const enc = b64Encode(payload);
    const url = location.origin + '/#/r/' + enc;
    showResult(url);
  });

  document.getElementById('btnSaveSlug').addEventListener('click', async ()=>{
    const payload = collectPayload();
    if(!atLeastOne(payload.stores)){ alert('Add at least one store or web link'); return; }
    const slugCandidate = payload.slug || ('link-'+Date.now());
    try{
      const res = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: slugCandidate, payload })
      });
      const j = await res.json();
      if(!j.ok) return alert('Save error: ' + (j.error||'unknown'));
      saveLocal(j.slug, payload);
      const url = location.origin + '/s/' + encodeURIComponent(j.slug);
      showResult(url);
    }catch(err){ alert('Network error: ' + err.message); }
  });

  document.getElementById('btnOpenAdmin').addEventListener('click', ()=>{
    window.open('/admin', '_blank');
  });

})();
` }} />
    </>
  );
}
