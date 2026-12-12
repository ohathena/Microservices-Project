const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const axios = require("axios");
const amqplib = require("amqplib");

const {
  APP_SECRET,
  BASE_URL,
  EXCHANGE_NAME,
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

//Raise Events
module.exports.PublishCustomerEvent = async (payload) => {
  // axios.post("http://customer:8001/app-events/", { payload });
};

module.exports.PublishShoppingEvent = async (payload) => {
  // axios.post(`http://shopping:8003/app-events/`, { payload });
};

let activeChannel = null;

// Message Broker (RabbitMQ)
module.exports.CreateChannel = async () => {
  const maxRetries = 10;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[Products] Connecting to RabbitMQ at ${MSG_QUEUE_URL} (attempt ${attempt}/${maxRetries})...`);
      const connection = await amqplib.connect(MSG_QUEUE_URL);
      const channel = await connection.createChannel();
      await channel.assertExchange(EXCHANGE_NAME, "direct", { durable: true });
      console.log("✅ [Products] RabbitMQ channel established.");

      connection.on("error", (err) => {
        console.warn("⚠️ [Products] RabbitMQ error:", err.message);
        activeChannel = null;
      });
      connection.on("close", () => {
        console.warn("⚠️ [Products] RabbitMQ closed.");
        activeChannel = null;
      });

      activeChannel = channel;
      return channel;
    } catch (err) {
      console.warn(`[Products] RabbitMQ attempt ${attempt}/${maxRetries} failed:`, err.message);
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  }
  console.log("⚠️ RabbitMQ unavailable; products service running without message broker.");
  return null;
};

module.exports.PublishMessage = (channel, service, msg) => {
  const ch = channel || activeChannel;
  if (!ch) {
    console.warn("⚠️ [Products] RabbitMQ channel unavailable, skipping publish to:", service);
    return;
  }

  setImmediate(() => {
    try {
      const payload = typeof msg === "string" ? msg : JSON.stringify(msg);
      ch.publish(EXCHANGE_NAME, service, Buffer.from(payload), {
        persistent: true,
      });
      console.log(`✉️ [Products -> RabbitMQ] Published event to ${service}`);
    } catch (err) {
      console.error("❌ [Products] Error publishing message:", err.message);
    }
  });
};
