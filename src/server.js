const http = require("http");
const mongoose = require("mongoose");
const app = require("./app");
const connectDB = require("./config/db");
const initSocket = require("./socket");
const env = require("./config/env");
const logger = require("./config/logger");

async function start() {
  await connectDB();

  const server = http.createServer(app);
  const io = initSocket(server);
  app.set("io", io); // makes io available to controllers via req.app.get("io")

  server.listen(env.port, () => {
    logger.info(`Aqua Bits API running on port ${env.port} [${env.nodeEnv}]`);
    logger.info(`Allowed CORS origins: ${env.allowedOrigins.join(", ")}`);
  });

  // ---- Graceful shutdown helpers ----
  async function gracefulShutdown(signal) {
    logger.info(`${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      try {
        await mongoose.connection.close(false);
        logger.info("MongoDB connection closed.");
      } catch (err) {
        logger.error(`Error closing MongoDB: ${err.message}`);
      }
      process.exit(0);
    });
    // Force exit if server hasn't closed in 10 s
    setTimeout(() => {
      logger.error("Could not close connections in time, forcing shutdown.");
      process.exit(1);
    }, 10000);
  }

  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT",  () => gracefulShutdown("SIGINT"));  // Ctrl+C in dev

  process.on("unhandledRejection", (err) => {
    logger.error(`Unhandled Rejection: ${err.message}`);
    server.close(() => process.exit(1));
  });

  process.on("uncaughtException", (err) => {
    logger.error(`Uncaught Exception: ${err.message}\n${err.stack}`);
    process.exit(1);
  });
}

start();
