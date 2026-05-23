const express = require("express");
const { redis } = require("../config/redis");
const authenticate = require("../middleware/auth");

const router = express.Router();

const getPlayerFromDB = async (username) => {
  await new Promise((resolve) => setTimeout(resolve, 200));
  return {
    username,
    rank: "Gold",
    gamesPlayed: Math.floor(Math.random() * 100),
    winRate: "67%",
    fetchedFrom: "DATABASE",
  };
};

router.get("/:username", authenticate, async (req, res) => {
  const { username } = req.params;
  const cacheKey = `player:${username}`;

  try {
    const cached = await redis.get(cacheKey);

    if (cached) {
      const data = JSON.parse(cached);
      return res.json({ ...data, fetchedFrom: "REDIS CACHE ✅" });
    }

    const player = await getPlayerFromDB(username);
    await redis.setex(cacheKey, 300, JSON.stringify(player));

    res.json({ ...player, fetchedFrom: "DATABASE ❌ (now cached)" });
  } catch (err) {
    res.status(500).json({ error: "Could not fetch player" });
  }
});

router.delete("/:username/cache", authenticate, async (req, res) => {
  await redis.del(`player:${req.params.username}`);
  res.json({ message: "Cache cleared. Next request fetches fresh data." });
});

module.exports = router;