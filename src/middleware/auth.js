const { redis } = require("../config/redis");

const authenticate = async (req, res, next) => {
  const sessionId = req.headers["x-session-id"];

  if (!sessionId) {
    return res.status(401).json({ error: "No session ID provided" });
  }

  try {
    const sessionData = await redis.get(`session:${sessionId}`);

    if (!sessionData) {
      return res.status(401).json({ error: "Invalid or expired session" });
    }

    req.user = JSON.parse(sessionData);

    // Sliding expiry — reset TTL on every request
    await redis.expire(`session:${sessionId}`, 3600);

    next();
  } catch (err) {
    res.status(500).json({ error: "Session error" });
  }
};

module.exports = authenticate;