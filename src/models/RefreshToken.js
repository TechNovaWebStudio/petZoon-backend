const mongoose = require("mongoose");
const { Schema } = mongoose;

/**
 * Every issued refresh token is stored (hashed) so it can be revoked
 * individually (logout) or in bulk (logout-all-devices / password change),
 * and so rotation can detect re-use of an already-rotated token.
 */
const refreshTokenSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    userAgent: { type: String, default: null },
    ip: { type: String, default: null },
    isRevoked: { type: Boolean, default: false },
    replacedByHash: { type: String, default: null },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("RefreshToken", refreshTokenSchema);
