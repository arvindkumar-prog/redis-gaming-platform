const { subscriber } = require("../config/redis");

const startSubscriber = () => {
  subscriber.subscribe("game-events", (err, count) => {
    if (err) {
      console.error("Failed to subscribe:", err);
      return;
    }
    console.log(`📡 Subscribed to ${count} channel(s). Listening for events...`);
  });

  subscriber.on("message", (channel, message) => {
    const event = JSON.parse(message);

    if (event.type === "SCORE_UPDATE") {
      console.log(`\n📨 New Score Event!`);
      console.log(`   🏆 ${event.username} scored ${event.score} points!`);
      console.log(`   📊 New rank: #${event.rank}`);
      console.log(`   ⏰ At: ${event.timestamp}`);
    }
  });
};

module.exports = { startSubscriber };