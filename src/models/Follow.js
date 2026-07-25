const mongoose = require("mongoose");
const { Schema } = mongoose;

/**
 * Enforces the platform rule: only a User can follow a Breeder.
 * Breeder -> Breeder, Breeder -> User and User -> User are never created
 * (blocked at the controller level before this model is touched).
 */
const followSchema = new Schema(
  {
    follower: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    breeder: { type: Schema.Types.ObjectId, ref: "Breeder", required: true, index: true },
  },
  { timestamps: true }
);

followSchema.index({ follower: 1, breeder: 1 }, { unique: true });

module.exports = mongoose.model("Follow", followSchema);
