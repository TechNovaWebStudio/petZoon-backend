const { Server } = require("socket.io");
const { verifyAccessToken } = require("../utils/jwt");
const env = require("../config/env");
const logger = require("../config/logger");

/**
 * Each connected client joins a room named `user:<userId>` (derived from
 * their access token) so the notification service can target them directly
 * via io.to(`user:${userId}`).emit(...). No chat/messaging — notifications only.
 */
function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: env.clientUrl, credentials: true },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(); // allow anonymous connections; they just won't join a room
      const decoded = verifyAccessToken(token);
      socket.userId = decoded.sub;
      next();
    } catch (err) {
      next(); // treat as anonymous rather than rejecting the socket
    }
  });

  io.on("connection", (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
      logger.info(`Socket connected for user ${socket.userId}`);
    }

    socket.on("disconnect", () => {
      if (socket.userId) logger.info(`Socket disconnected for user ${socket.userId}`);
    });
  });

  return io;
}

module.exports = initSocket;
