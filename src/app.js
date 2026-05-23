require("dotenv").config();
const express = require("express");

const { startSubscriber } = require("./services/pubsub");
const rateLimiter = require("./middleware/rateLimiter");
const authRoutes = require("./routes/auth");
const playerRoutes = require("./routes/player");
const gameRoutes = require("./routes/game");
const leaderboardRoutes = require("./routes/leaderboard");

const app = express();

app.use(express.json());
app.use(rateLimiter);

app.use("/auth", authRoutes);
app.use("/player", playerRoutes);
app.use("/game", gameRoutes);
app.use("/leaderboard", leaderboardRoutes);

app.get("/health", (req, res) => {
  res.json({ status: "ok", time: new Date() });
});

startSubscriber();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});