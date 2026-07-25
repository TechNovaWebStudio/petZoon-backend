const mongoose = require("mongoose");
const env = require("./env");
const logger = require("./logger");

mongoose.set("strictQuery", true);

async function connectDB() {
  try {
    await mongoose.connect(env.mongoUri, {
      // Mongoose 8 no longer needs useNewUrlParser/useUnifiedTopology, kept minimal on purpose.
      autoIndex: env.nodeEnv !== "production",
    });
    logger.info(`MongoDB connected -> ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    logger.error(`MongoDB connection error: ${err.message}`);
    process.exit(1);
  }

  mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB disconnected");
  });
}

module.exports = connectDB;
