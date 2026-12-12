const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const amqplib = require("amqplib");

const {
  APP_SECRET,
  EXCHANGE_NAME,
  SHOPPING_SERVICE,
  MSG_QUEUE_URL,
} = require("../config");

//Utility functions
module.exports.GenerateSalt = async () => {
  return await bcrypt.genSalt();
};

module.exports.GeneratePassword = async (password, salt) => {
  return await bcrypt.hash(password, salt);
};

module.exports.ValidatePassword = async (
  enteredPassword,
  savedPassword,
  salt
) => {
  return (await this.GeneratePassword(enteredPassword, salt)) === savedPassword;
};

module.exports.GenerateSignature = async (payload) => {
  try {
    return await jwt.sign(payload, APP_SECRET, { expiresIn: "30d" });
  } catch (error) {
    console.log(error);
    return error;
  }
};

module.exports.ValidateSignature = async (req) => {
  try {
    const signature = req.get("Authorization");
    console.log(signature);
    const payload = await jwt.verify(signature.split(" ")[1], APP_SECRET);
    req.user = payload;
    return true;
  } catch (error) {
    console.log(error);
    return false;
  }
};

module.exports.FormateData = (data) => {
  if (data) {
    return { data };
  } else {
    throw new Error("Data Not found!");
  }
};

let activeChannel = null;

// Message Broker (RabbitMQ)
module.exports.CreateChannel = async () => {
  const maxRetries = 10;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[Shopping] Connecting to RabbitMQ at ${MSG_QUEUE_URL} (attempt ${attempt}/${maxRetries})...`);
      const connection = await amqplib.connect(MSG_QUEUE_URL);
      const channel = await connection.createChannel();
      await channel.assertExchange(EXCHANGE_NAME, "direct", { durable: true });
      console.log("✅ [Shopping] RabbitMQ channel established.");

      connection.on("error", (err) => {
        console.warn("⚠️ [Shopping] RabbitMQ connection error:", err.message);
        activeChannel = null;
      });
      connection.on("close", () => {
        console.warn("⚠️ [Shopping] RabbitMQ connection closed.");
        activeChannel = null;
      });

      activeChannel = channel;
      return channel;
    } catch (err) {
      console.warn(`[Shopping] RabbitMQ attempt ${attempt}/${maxRetries} failed:`, err.message);
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  }
  console.log("⚠️ RabbitMQ unavailable; shopping service running without message broker.");
  return null;
};

module.exports.PublishMessage = (channel, service, msg) => {
  const ch = channel || activeChannel;
  if (!ch) {
    console.warn("⚠️ [Shopping] RabbitMQ channel unavailable, skipping publish to:", service);
    return;
  }

  setImmediate(() => {
    try {
      const payload = typeof msg === "string" ? msg : JSON.stringify(msg);
      ch.publish(EXCHANGE_NAME, service, Buffer.from(payload), {
        persistent: true,
      });
      console.log(`✉️ [Shopping -> RabbitMQ] Published event to ${service}`);
    } catch (err) {
      console.error("❌ [Shopping] Error publishing message:", err.message);
    }
  });
};

module.exports.SubscribeMessage = async (channel, service) => {
  const ch = channel || activeChannel;
  if (!ch) {
    console.warn("⚠️ [Shopping] RabbitMQ channel unavailable, skipping subscribe.");
    return;
  }

  try {
    await ch.assertExchange(EXCHANGE_NAME, "direct", { durable: true });
    const q = await ch.assertQueue("shopping_service_queue", { durable: true });
    await ch.bindQueue(q.queue, EXCHANGE_NAME, SHOPPING_SERVICE);

    ch.consume(
      q.queue,
      async (msg) => {
        if (!msg) return;
        try {
          await service.SubscribeEvents(msg.content.toString());
          ch.ack(msg);
        } catch (err) {
          console.error("❌ [Shopping] Error processing message:", err.message);
          ch.nack(msg, false, false);
        }
      },
      { noAck: false }
    );
    console.log("🚀 [Shopping] Subscribed to shopping_service_queue");
  } catch (err) {
    console.error("❌ [Shopping] SubscribeMessage error:", err.message);
  }
};
