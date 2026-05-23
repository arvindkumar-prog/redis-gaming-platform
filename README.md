# 🎮 Redis Gaming Leaderboard Platform

A production-ready Node.js backend that demonstrates all 5 core Redis use cases in a single real-world project. Built as a multiplayer gaming platform where players register, login, submit scores, and compete on a live leaderboard.

---

## 🧠 Why This Project?

Most tutorials show Redis only as a cache. This project goes further — it uses Redis for 5 completely different purposes, showing how a single tool can solve multiple engineering problems in a real backend system.

---

## 🚀 Redis Features Demonstrated

### 1. 🗄️ Caching — /player/:username

Player profiles are cached in Redis after the first database fetch.

- First request → hits the slow database → stores result in Redis with a 5 minute TTL
- Second request → served instantly from Redis cache
- Response includes fetchedFrom field so you can see the difference clearly

Redis commands used: SETEX, GET, DEL

---

### 2. 🔐 Session Store — /auth/login

Instead of storing sessions in a database, sessions live in Redis with a 1 hour TTL.

- On login → generates a unique sessionId (UUID) → stores username and loginTime in Redis
- Every protected request → looks up sessionId in Redis to authenticate the user
- Uses sliding expiry — TTL resets on every request so active users never get logged out
- On logout → session is instantly deleted from Redis

Redis commands used: SETEX, GET, EXPIRE, DEL

---

### 3. 🚦 Rate Limiter — Applied to all routes

Every IP address is limited to 30 requests per minute.

- Uses atomic INCR command — no race conditions even with multiple servers
- TTL set only on the first request — counter auto-resets every 60 seconds
- Returns X-RateLimit-Remaining header so clients know how many requests they have left
- Returns 429 Too Many Requests with retry time when limit is exceeded

Redis commands used: INCR, EXPIRE, TTL

---

### 4. 🏆 Leaderboard — /leaderboard/top and /leaderboard/me

Real-time leaderboard using Redis Sorted Sets — scores are always kept sorted automatically.

- Submit a score → instantly ranked among all players
- Fetch top 10 → always accurate, no sorting needed in application code
- Get your rank → returns rank, score, total players, and percentile
- Only updates if new score is higher than personal best

Redis commands used: ZADD, ZREVRANGE, ZREVRANK, ZSCORE, ZCARD

---

### 5. 📡 Pub/Sub — Triggered on every score submission

Every time a player submits a new high score, an event is published to a Redis channel.

- Uses a separate Redis connection dedicated to subscribing (required by Redis protocol)
- Any number of services can subscribe and react to score events independently
- In a real app this would trigger: push notifications, emails, achievement checks, WebSocket updates

Redis commands used: PUBLISH, SUBSCRIBE

---

## 🛠 Tech Stack

| Tool      | Purpose                          |
|-----------|----------------------------------|
| Node.js   | Runtime                          |
| Express   | HTTP framework                   |
| ioredis   | Redis client for Node.js         |
| bcryptjs  | Password hashing                 |
| uuid      | Unique session ID generation     |
| dotenv    | Environment variable management  |
| nodemon   | Auto-restart during development  |

---

## 📁 Project Structure

    redis-gaming-platform/
    ├── src/
    │   ├── config/
    │   │   └── redis.js          → Redis connections (main + subscriber)
    │   ├── middleware/
    │   │   ├── auth.js           → Session-based authentication
    │   │   └── rateLimiter.js    → IP-based rate limiting
    │   ├── routes/
    │   │   ├── auth.js           → Register, Login, Logout
    │   │   ├── player.js         → Player profile with caching
    │   │   ├── game.js           → Score submission
    │   │   └── leaderboard.js    → Rankings and percentile
    │   ├── services/
    │   │   └── pubsub.js         → Pub/Sub event listener
    │   └── app.js                → App entry point
    ├── .env
    ├── .gitignore
    ├── test.http
    └── package.json

---

## ⚙️ Local Setup

### Prerequisites
- Node.js v18 or higher
- Redis v6 or higher

### Steps

1. Clone the repo and go into the folder

        git clone https://github.com/YOUR_USERNAME/redis-gaming-platform.git
        cd redis-gaming-platform

2. Install dependencies

        npm install

3. Create a .env file with the following content

        PORT=3000
        REDIS_URL=redis://localhost:6379

4. Make sure Redis is running on your machine

5. Start the app

        npm run dev

You should see this in the terminal:

    🚀 Server running on http://localhost:3000
    ✅ Redis connected
    📡 Subscribed to 1 channel(s). Listening for events...

---

## 📡 API Endpoints

### Auth

| Method | Endpoint       | Description                  | Auth Required |
|--------|----------------|------------------------------|---------------|
| POST   | /auth/register | Register a new player        | No            |
| POST   | /auth/login    | Login and receive sessionId  | No            |
| POST   | /auth/logout   | Invalidate session           | No            |

### Player

| Method | Endpoint                  | Description                  | Auth Required |
|--------|---------------------------|------------------------------|---------------|
| GET    | /player/:username         | Get player profile (cached)  | Yes           |
| DELETE | /player/:username/cache   | Clear player cache           | Yes           |

### Game

| Method | Endpoint     | Description      | Auth Required |
|--------|--------------|------------------|---------------|
| POST   | /game/score  | Submit a score   | Yes           |

### Leaderboard

| Method | Endpoint          | Description                 | Auth Required |
|--------|-------------------|-----------------------------|---------------|
| GET    | /leaderboard/top  | Top 10 players              | Yes           |
| GET    | /leaderboard/me   | My rank and percentile      | Yes           |

For authenticated routes, include this in the request header:

    x-session-id: YOUR_SESSION_ID

---

## 🔄 Request Lifecycle

    Incoming Request
          ↓
    Rate Limiter → over limit? → 429 response
          ↓
    Route Handler
          ↓
    Auth Middleware → invalid session? → 401 response
          ↓
    Business Logic
          ↓
    Redis operations (cache / leaderboard / publish)
          ↓
    Response sent back

---

## 💡 Key Engineering Decisions

**Why Redis for sessions instead of JWT?**
Sessions in Redis can be instantly invalidated on logout. JWT tokens cannot be revoked before expiry — a security weakness. Redis sessions give full control.

**Why INCR for rate limiting instead of a timestamp list?**
INCR is a single atomic operation — it reads and increments in one step with no gap for race conditions. Using timestamps would require multiple operations and complex locking logic.

**Why Sorted Sets for leaderboard instead of sorting in code?**
Redis maintains sort order automatically on every insert at O(log N). Sorting in application code on every request would be O(N log N) and does not scale with millions of players.

**Why a separate Redis connection for Pub/Sub?**
Redis protocol requires that a client in subscriber mode can only listen — it cannot issue other commands. A second connection keeps normal operations unaffected.

---