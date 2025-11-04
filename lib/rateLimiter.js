/**
 * Lightweight rate limiter (in-memory token bucket).
 * Not perfect on serverless multi-instance environments, but good as an easy default.
 *
 * Usage:
 *  const allowed = rateLimiter.check(ip, { tokens: 30, interval: 60_000 });
 */

const DEFAULT_TOKENS = 30;
const DEFAULT_INTERVAL = 60_000;

function getStore() {
  if (!globalThis.__SL_RATE_LIMITER__) globalThis.__SL_RATE_LIMITER__ = new Map();
  return globalThis.__SL_RATE_LIMITER__;
}

export function checkRate(ip, opts = {}) {
  const tokens = opts.tokens || DEFAULT_TOKENS;
  const interval = opts.interval || DEFAULT_INTERVAL;
  const store = getStore();
  const now = Date.now();
  let rec = store.get(ip);
  if (!rec) {
    rec = { tokens, last: now };
    store.set(ip, rec);
  }
  // refill tokens
  const elapsed = now - rec.last;
  if (elapsed > 0) {
    const refill = Math.floor(elapsed / interval) * tokens;
    if (refill > 0) {
      rec.tokens = Math.min(tokens, rec.tokens + refill);
      rec.last = now;
    }
  }
  if (rec.tokens > 0) {
    rec.tokens -= 1;
    store.set(ip, rec);
    return { ok: true, remaining: rec.tokens };
  } else {
    return { ok: false, remaining: 0 };
  }
}
