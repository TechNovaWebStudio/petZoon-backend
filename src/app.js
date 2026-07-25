const express = require("express");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const compression = require("compression");

const env = require("./config/env");
const logger = require("./config/logger");
const routes = require("./routes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");
const { globalLimiter } = require("./middleware/rateLimiter");
const {
  helmetMiddleware,
  corsMiddleware,
  mongoSanitizeMiddleware,
  xssMiddleware,
} = require("./middleware/security");

const app = express();

// Trust the first proxy hop (needed for correct req.ip behind a load balancer / reverse proxy)
app.set("trust proxy", 1);

// --- Security ---
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(mongoSanitizeMiddleware);
app.use(xssMiddleware);

// --- Core middleware ---
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
app.use(compression());

// --- Logging ---
app.use(morgan(env.nodeEnv === "production" ? "combined" : "dev", { stream: logger.stream }));

// --- Rate limiting (applied globally; auth routes have their own tighter limiter) ---
app.use("/api/", globalLimiter);

// --- Routes ---
app.use("/api/v1", routes);

app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "Welcome to the Aqua Bits API.", docs: "/api/v1/health" });
});

// --- 404 + centralised error handling (must be last) ---
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
