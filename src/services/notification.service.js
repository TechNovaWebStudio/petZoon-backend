const { Notification } = require("../models");

/**
 * Creates a notification. If a socket.io instance is attached to the app
 * (see src/socket), it also pushes it in real-time to the recipient's room.
 */
async function notify({ recipient, sender = null, type, targetType = null, targetId = null, message, io = null }) {
  // Don't notify users about their own actions (e.g. liking your own post).
  if (sender && recipient.toString() === sender.toString()) return null;

  const notification = await Notification.create({ recipient, sender, type, targetType, targetId, message });

  if (io) {
    io.to(`user:${recipient.toString()}`).emit("notification:new", notification);
  }

  return notification;
}

async function notifyMany(recipients, payload) {
  return Promise.all(recipients.map((recipient) => notify({ ...payload, recipient })));
}

module.exports = { notify, notifyMany };
