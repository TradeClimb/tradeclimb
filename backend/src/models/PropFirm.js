import mongoose from "mongoose";

const propFirmSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    commissionPerContract: { type: Number, default: 0 },
    notes: String,
  },
  { timestamps: true }
);

propFirmSchema.index({ userId: 1, name: 1 }, { unique: true });

export default mongoose.model("PropFirm", propFirmSchema);
