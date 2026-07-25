// Central place for every enum/const used across the app.
// Keeping these here avoids "magic strings" scattered through controllers/models.

const ROLES = Object.freeze({
  USER: "user",
  BREEDER: "breeder",
  SUPER_ADMIN: "super_admin",
});
// NOTE: "guest" is not a persisted role — it simply means "no valid access token".

const BREEDER_APPLICATION_STATUS = Object.freeze({
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
});

const ACCOUNT_STATUS = Object.freeze({
  ACTIVE: "active",
  SUSPENDED: "suspended",
  BANNED: "banned",
  DELETED: "deleted",
});

const POST_STATUS = Object.freeze({
  PUBLISHED: "published",
  HIDDEN: "hidden",
  DELETED: "deleted",
});

const REPORT_TARGET_TYPE = Object.freeze({
  POST: "post",
  SHORT: "short",
  COMMENT: "comment",
  USER: "user",
  BREEDER: "breeder",
});

const REPORT_REASONS = Object.freeze([
  "spam",
  "scam",
  "harassment",
  "animal_abuse",
  "fake_information",
  "copyright",
  "inappropriate_content",
  "other",
]);

const REPORT_STATUS = Object.freeze({
  PENDING: "pending",
  RESOLVED: "resolved",
  DISMISSED: "dismissed",
});

const LIKE_TARGET_TYPE = Object.freeze({
  POST: "post",
  SHORT: "short",
  COMMENT: "comment",
});

const NOTIFICATION_TYPE = Object.freeze({
  LIKE: "like",
  COMMENT: "comment",
  REPLY: "reply",
  FOLLOW: "follow",
  BREEDER_APPROVED: "breeder_approved",
  BREEDER_REJECTED: "breeder_rejected",
  REPORT_STATUS: "report_status",
  GLOBAL: "global",
  ADMIN: "admin",
});

const FEED_TYPES = Object.freeze([
  "latest",
  "trending",
  "popular",
  "nearby",
  "following",
  "recommended",
]);

module.exports = {
  ROLES,
  BREEDER_APPLICATION_STATUS,
  ACCOUNT_STATUS,
  POST_STATUS,
  REPORT_TARGET_TYPE,
  REPORT_REASONS,
  REPORT_STATUS,
  LIKE_TARGET_TYPE,
  NOTIFICATION_TYPE,
  FEED_TYPES,
};
