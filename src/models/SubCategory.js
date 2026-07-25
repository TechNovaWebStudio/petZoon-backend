const mongoose = require("mongoose");
const { Schema } = mongoose;

const subCategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, index: true },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    image: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    description: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

subCategorySchema.index({ category: 1, slug: 1 }, { unique: true });

subCategorySchema.pre("validate", function generateSlug(next) {
  if (this.name && (!this.slug || this.isModified("name"))) {
    this.slug = this.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  }
  next();
});

module.exports = mongoose.model("SubCategory", subCategorySchema);
