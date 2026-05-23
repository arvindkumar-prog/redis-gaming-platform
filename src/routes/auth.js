const express = require("express");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const { redis } = require("../config/redis");

const router = express.Router();

const users = {};

router.post("/register", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password)
    return res.status(400).json({ error: "Username and password required" });

  if (users[username])
    return res.status(400).json({ error: "Username already taken" });

  const hashedPassword = await bcrypt.hash(password, 10);
  users[username] = { username, password: hashedPassword, createdAt: new Date() };

  res.status(201).json({ message: `Welcome, ${username}! Now login.` });
});

router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = users[username];

  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ error: "Invalid credentials" });

  const sessionId = uuidv4();
  const sessionData = { username, loginTime: new Date() };

  await redis.setex(`session:${sessionId}`, 3600, JSON.stringify(sessionData));

  res.json({
    message: "Logged in successfully!",
    sessionId,
    expiresIn: "1 hour",
  });
});

router.post("/logout", async (req, res) => {
  const sessionId = req.headers["x-session-id"];

  if (sessionId) {
    await redis.del(`session:${sessionId}`);
  }

  res.json({ message: "Logged out successfully" });
});

module.exports = router;