const { redis } = require("../config/redis");

const rateLimiter = async (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  const key = `rate:${ip}`;

  try {
    const requests = await redis.incr(key);

    if (requests === 1) {
      await redis.expire(key, 60);
    }

    res.setHeader("X-RateLimit-Limit", 30);
    res.setHeader("X-RateLimit-Remaining", Math.max(0, 30 - requests));

    if (requests > 30) {
      const ttl = await redis.ttl(key);
      return res.status(429).json({
        error: "Too many requests",
        retryAfter: `${ttl} seconds`,
      });
    }

    next();
  } catch (err) {
    console.error("Rate limiter error:", err);
    next();
  }
};

module.exports = rateLimiter;