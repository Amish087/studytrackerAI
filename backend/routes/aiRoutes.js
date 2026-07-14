import express from "express";
import Session from "../models/sessionModel.js";
import Quiz from "../models/quizModel.js";
import { answerStudyQuestion, explainRecommendations, generateQuiz, isAiConfigured } from "../services/aiService.js";
import { buildStudySummary, createDeterministicRecommendations, getDateRange } from "../services/studyAnalytics.js";

const router = express.Router(); const validDifficulty = new Set(["easy", "medium", "hard"]);
function rangeFrom(body = {}) { if (body.from && body.to) return { from: body.from, to: body.to }; return getDateRange(Math.min(365, Math.max(1, Number(body.days) || 7))); }
async function context(range) { const sessions = await Session.find({ date: { $gte: range.from, $lte: range.to } }).sort({ date: -1 }).lean(); return { sessions, summary: buildStudySummary(sessions) }; }

router.post("/quiz", async (req, res) => {
  try {
    const range = rangeFrom(req.body); const count = Math.min(15, Math.max(1, Number(req.body.count) || 5));
    const difficulty = validDifficulty.has(req.body.difficulty) ? req.body.difficulty : "medium";
    const { sessions, summary } = await context(range);
    if (!sessions.length) return res.status(400).json({ error: "No study sessions were found for this period." });
    const quizData = await generateQuiz({ range, summary }, count, difficulty);
    const quiz = await Quiz.create({ ...quizData, period: range, subjects: summary.map((item) => item.subject) });
    res.status(201).json(quiz);
  } catch (error) { res.status(error.status || 500).json({ error: error.message || "Unable to generate a quiz." }); }
});

router.post("/quiz/:id/submit", async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id); if (!quiz) return res.status(404).json({ error: "Quiz not found." });
    const answers = Array.isArray(req.body.answers) ? req.body.answers.map(Number) : [];
    const score = quiz.questions.reduce((total, question, index) => total + (answers[index] === question.correctAnswer ? 1 : 0), 0);
    quiz.answers = answers; quiz.score = score; quiz.total = quiz.questions.length; await quiz.save();
    res.json({ score, total: quiz.total, questions: quiz.questions });
  } catch { res.status(400).json({ error: "Unable to submit this quiz." }); }
});

router.post("/ask", async (req, res) => {
  try {
    const question = String(req.body.question || "").trim();
    if (!question || question.length > 1000) return res.status(400).json({ error: "Enter a question of up to 1000 characters." });
    const range = rangeFrom(req.body); const { summary } = await context(range);
    res.json(await answerStudyQuestion({ range, summary }, question));
  } catch (error) { res.status(error.status || 500).json({ error: error.message || "Unable to answer the question." }); }
});

router.get("/recommendations", async (req, res) => {
  try {
    const range = rangeFrom(req.query); const { sessions, summary } = await context(range);
    if (!sessions.length) return res.status(400).json({ error: "Add study sessions before requesting recommendations." });
    const recommendations = createDeterministicRecommendations(sessions);
    const coaching = isAiConfigured() ? await explainRecommendations(summary, recommendations) : null;
    res.json({ range, summary, recommendations, coaching });
  } catch (error) { res.status(error.status || 500).json({ error: error.message || "Unable to create recommendations." }); }
});

export default router;
