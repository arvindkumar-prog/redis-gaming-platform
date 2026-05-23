const express = require("express");
const { redis } = require("../config/redis");
const authenticate = require("../middleware/auth");

const router = express.Router();
const LEADERBOARD_KEY = "leaderboard:global";

router.get("/top", authenticate, async (req, res) => {
  const top10 = await redis.zrevrange(LEADERBOARD_KEY, 0, 9, "WITHSCORES");

  const leaderboard = [];
  for (let i = 0; i < top10.length; i += 2) {
    leaderboard.push({
      rank: i / 2 + 1,
      username: top10[i],
      score: parseInt(top10[i + 1]),
    });
  }

  res.json({ leaderboard, total: leaderboard.length });
});

router.get("/me", authenticate, async (req, res) => {
  const { username } = req.user;

  const rank = await redis.zrevrank(LEADERBOARD_KEY, username);
  const score = await redis.zscore(LEADERBOARD_KEY, username);
  const totalPlayers = await redis.zcard(LEADERBOARD_KEY);

  if (rank === null)
    return res.json({ message: "You haven't submitted a score yet!" });

  res.json({
    username,
    rank: rank + 1,
    score: parseFloat(score),
    totalPlayers,
    percentile: (((totalPlayers - rank) / totalPlayers) * 100).toFixed(1) + "%",
  });
});

module.exports = router;