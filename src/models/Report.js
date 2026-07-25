const mongoose = require("mongoose");
const { Schema } = mongoose;
const { REPORT_TARGET_TYPE, REPORT_REASONS, REPORT_STATUS } = require("../constants");

const reportSchema = new Schema(
  {
    reportedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: Object.values(REPORT_TARGET_TYPE), required: true },
    targetId: { type: Schema.Types.ObjectId, required: true, refPath: "targetType" },

    reason: { type: String, enum: REPORT_REASONS, required: true },
    details: { type: String, maxlength: 1000, default: "" },

    status: { type: String, enum: Object.values(REPORT_STATUS), default: REPORT_STATUS.PENDING },
    resolvedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    resolutionNote: { type: String, default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

reportSchema.index({ targetType: 1, targetId: 1 });
reportSchema.index({ reportedBy: 1, targetType: 1, targetId: 1 }, { unique: true });

module.exports = mongoose.model("Report", reportSchema);
