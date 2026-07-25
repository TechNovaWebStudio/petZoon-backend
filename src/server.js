const http = require("http");
const mongoose = require("mongoose");
const app = require("./app");
const connectDB = require("./config/db");
const initSocket = require("./socket");
const env = require("./config/env");
const logger = require("./config/logger");

async function start() {
  try {
    // 1. Connect to MongoDB Atlas
    await connectDB();

    // 2. Initialize HTTP Server and Socket.io
    const server = http.createServer(app);
    const io = initSocket(server);
    app.set("io", io); // Makes io available to controllers via req.app.get("io")

    // 3. Port & Host Setup for Render Deployment
    const PORT = process.env.PORT || env.port || 10000;
    const HOST = "0.0.0.0"; // Binding to 0.0.0.0 is required for Render/Docker

    server.listen(PORT, HOST, () => {
      logger.info(`Aqua Bits API running on port ${PORT} [${env.nodeEnv || "production"}]`);
      
      // Safe check for allowedOrigins array
      if (env.allowedOrigins && Array.isArray(env.allowedOrigins)) {
        logger.info(`Allowed CORS origins: ${env.allowedOrigins.join(", ")}`);
      } else {
        logger.info(`Allowed CORS origins: ${process.env.CLIENT_URL || "*"}`);
      }
    });

    // 4. Graceful Shutdown Helpers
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

      // Force exit if server hasn't closed in 10s
      setTimeout(() => {
        logger.error("Could not close connections in time, forcing shutdown.");
        process.exit(1);
      }, 10000);
    }

    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
    process.on("SIGINT", () => gracefulShutdown("SIGINT"));

    process.on("unhandledRejection", (err) => {
      logger.error(`Unhandled Rejection: ${err.message}`);
      server.close(() => process.exit(1));
    });

    process.on("uncaughtException", (err) => {
      logger.error(`Uncaught Exception: ${err.message}\n${err.stack}`);
      process.exit(1);
    });

  } catch (error) {
    logger.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
}

start();