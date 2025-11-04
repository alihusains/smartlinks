import { getLink, logClick, ensureSchema } from '../../lib/db';
import UAParser from 'ua-parser-js';

export async function getServerSideProps({ params, req, res, query }) {
  const slug = params.slug;
  if (!slug) {
    res.statusCode = 400;
    res.end('Missing slug');
    return { props: {} };
  }

  // ensure DB schema exists
  await ensureSchema();

  const payload = await getLink(slug);
  if (!payload) {
    res.statusCode = 404;
    res.end('Not found');
    return { props: {} };
  }

  const ua = req.headers['user-agent'] || '';
  const parser = new UAParser(ua);
  const os = parser.getOS();
  const device = parser.getDevice();

  // platform mapping
  let platform = 'web';
  if (/iphone|ipad|ipod/i.test(ua) && !/android/i.test(ua)) platform = 'apple';
  else if (/huawei/i.test(ua)) platform = 'huawei';
  else if (/samsung/i.test(ua)) platform = 'samsung';
  else if (/android/i.test(ua)) platform = 'google';
  else if (/windows/i.test(ua)) platform = 'microsoft';

  const stores = payload.stores || {};
  const fallbackOrder = {
    apple: ['apple','google','huawei','samsung','amazon','apkpure','web'],
    google: ['google','huawei','samsung','apkpure','amazon','web','apple'],
    huawei: ['huawei','apkpure','google','web','amazon','samsung','apple'],
    samsung: ['samsung','google','apkpure','web','amazon','huawei','apple'],
    microsoft: ['microsoft','web','apkpure','google'],
    web: ['web','google','apple','apkpure']
  };

  let target = stores[platform] || null;
  if (!target) {
    const order = fallbackOrder[platform] || ['web','google','apple'];
    for (const k of order) if (stores[k]) { target = stores[k]; break; }
  }

  if (!target) {
    res.statusCode = 404;
    res.end('No target configured for this slug');
    return { props: {} };
  }

  // merge UTMs from payload and querystring
  const payloadUtms = payload.utms || {};
  const url = new URL(target);
  for (const k in payloadUtms) url.searchParams.set(k, payloadUtms[k]);
  for (const [k, v] of Object.entries(query || {})) {
    if (k.startsWith('utm_')) url.searchParams.set(k, v);
  }
  const finalUrl = url.toString();

  // log click (best-effort — don't block redirect)
  (async () => {
    try {
      await logClick({
        slug,
        platform,
        user_agent: ua,
        ip: (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(),
        referer: req.headers['referer'] || '',
        utm: Object.fromEntries(Object.entries(payloadUtms || {}))
      });
    } catch (e) {
      console.error('click log error', e);
    }
  })();

  // server-side redirect
  res.writeHead(302, { Location: finalUrl });
  res.end();
  return { props: {} };
}

export default function Page() {
  return null;
}
