import { incrementRateLimit } from "../config/redis.js";

/**
 * Redis-backed fixed-window rate limiting middleware.
 * Fails open gracefully if Redis is unavailable.
 */
export const createRateLimiter = ({
  windowSeconds = 60,
  maxRequests = 20,
  prefix = "ratelimit",
  message = "በጣም ብዙ ሙከራዎች ተደርገዋል! እባክዎ ትንሽ ቆይተው እንደገና ይሞክሩ (Too many requests).",
} = {}) => {
  return async (req, res, next) => {
    const clientIp = req.ip || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown";
    const key = `${prefix}:${clientIp}`;

    const result = await incrementRateLimit(key, windowSeconds);
    if (!result) {
      return next(); // Fail open when Redis is down
    }

    const remaining = Math.max(0, maxRequests - result.count);
    res.set("X-RateLimit-Limit", String(maxRequests));
    res.set("X-RateLimit-Remaining", String(remaining));
    if (result.ttl > 0) {
      res.set("X-RateLimit-Reset", String(result.ttl));
    }

    if (result.count > maxRequests) {
      return res.status(429).json({
        message,
        retryAfterSeconds: result.ttl > 0 ? result.ttl : windowSeconds,
      });
    }

    next();
  };
};

export default createRateLimiter;

