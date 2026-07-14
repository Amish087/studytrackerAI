import mongoose from "mongoose";

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: { type: [String], required: true },
  correctAnswer: { type: Number, required: true, min: 0, max: 3 },
  explanation: { type: String, required: true },
  topic: { type: String, default: "" },
  difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" }
}, { _id: false });

const quizSchema = new mongoose.Schema({
  title: { type: String, required: true },
  period: { from: String, to: String },
  subjects: { type: [String], default: [] },
  questions: { type: [questionSchema], required: true },
  score: { type: Number, min: 0 }, total: { type: Number, min: 0 }, answers: { type: [Number], default: [] }
}, { timestamps: true });

export default mongoose.model("Quiz", quizSchema);
