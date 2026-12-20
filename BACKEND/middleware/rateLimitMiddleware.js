/**
 * Lightweight in-memory sliding-window rate limiter per authenticated user or IP.
 */
export const createRateLimiter = ({
  windowMs = 30 * 1000,
  maxRequests = 20,
  message = 'Too many requests. Please wait a moment and try again.',
} = {}) => {
  const hits = new Map();

  // Periodically prune expired buckets to keep memory bounded
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, timestamps] of hits.entries()) {
      const fresh = timestamps.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
  }, windowMs);
  cleanupTimer.unref?.();

  return (req, res, next) => {
    const key = req.user?._id?.toString() || req.ip || 'anonymous';
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((ts) => now - ts < windowMs);

    if (recent.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        message,
      });
    }

    recent.push(now);
    hits.set(key, recent);
    return next();
  };
};
