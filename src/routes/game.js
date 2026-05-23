const express = require("express");
const { redis } = require("../config/redis");
const authenticate = require("../middleware/auth");

const router = express.Router();
const LEADERBOARD_KEY = "leaderboard:global";

router.post("/score", authenticate, async (req, res) => {
  const { score } = req.body;
  const { username } = req.user;

  if (!score || isNaN(score))
    return res.status(400).json({ error: "Valid score required" });

  const numericScore = parseInt(score);
  const currentScore = await redis.zscore(LEADERBOARD_KEY, username);

  if (!currentScore || numericScore > parseFloat(currentScore)) {
    await redis.zadd(LEADERBOARD_KEY, numericScore, username);

    const rank = await redis.zrevrank(LEADERBOARD_KEY, username);

    const event = JSON.stringify({
      type: "SCORE_UPDATE",
      username,
      score: numericScore,
      rank: rank + 1,
      timestamp: new Date(),
    });

    await redis.publish("game-events", event);

    return res.json({
      message: "New high score! 🎉",
      score: numericScore,
      rank: rank + 1,
    });
  }

  res.json({
    message: "Score not higher than your best. Keep trying!",
    bestScore: parseFloat(currentScore),
  });
});

module.exports = router;