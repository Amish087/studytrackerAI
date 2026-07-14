import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    subject: { type: String, required: true, trim: true },
    topic: { type: String, trim: true, default: "" },
    notes: { type: String, trim: true, maxlength: 1000, default: "" },
    hours: { type: Number, required: true, min: 0 },
    date: { type: String, required: true },
    confidence: { type: Number, min: 1, max: 5 },
    marks: { type: Number, min: 0, max: 100 }
  },
  { timestamps: true }
);

export default mongoose.model("Session", sessionSchema);
