/**
 * Lightweight per-user sliding-window rate limiter (no external dependency).
 */
function createRateLimiter({ windowMs = 60_000, max = 60, message = 'Too many requests, please slow down.' } = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const key = String(req.user?.id || req.ip || 'anon');
    const now = Date.now();
    const record = hits.get(key) || [];
    const recent = record.filter((ts) => now - ts < windowMs);

    if (recent.length >= max) {
      return res.status(429).json({ success: false, message });
    }

    recent.push(now);
    hits.set(key, recent);
    return next();
  };
}

module.exports = { createRateLimiter };
