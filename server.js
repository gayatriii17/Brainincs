import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 8080;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

app.get("/api/health", (_req, res) => res.json({ ok: true, geminiConfigured: Boolean(ai) }));

app.post("/api/generate-quiz", async (req, res) => {
  try {
    const { topic, difficulty = "medium", count = 8, focus = "" } = req.body || {};
    if (!topic || typeof topic !== "string" || topic.length > 100) {
      return res.status(400).json({ error: "Enter a topic (up to 100 characters)." });
    }
    if (!ai) return res.status(503).json({ error: "Gemini is not configured. Add GEMINI_API_KEY to your environment." });
    const safeCount = Math.min(10, Math.max(5, Number(count) || 8));
    const prompt = `You are Brainincs, an expert and encouraging learning-game designer.
Create exactly ${safeCount} original multiple-choice questions about "${topic.trim()}".
Difficulty: ${difficulty}. ${focus ? `Learner focus: ${focus}.` : ""}
Mix conceptual understanding, practical application and (where relevant) code-reading questions.
Avoid ambiguous wording, trick questions, duplicate questions and facts outside the topic.
Return ONLY valid JSON matching this schema:
{"title":"short engaging title","questions":[{"question":"...","options":["A","B","C","D"],"answerIndex":0,"explanation":"2-3 sentence explanation","hint":"one helpful clue","skill":"short skill label"}]}
Rules: exactly four distinct options; answerIndex is 0-3; explanation must teach why the answer is correct; hint must not reveal the answer; skill should identify the concept being tested.`;
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json", temperature: 0.7 }
    });
    const raw = response.text || "";
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.questions) || parsed.questions.length !== safeCount) {
      throw new Error("Gemini returned an unexpected quiz format. Please try again.");
    }
    const questions = parsed.questions.map((q, i) => {
      if (!q.question || !Array.isArray(q.options) || q.options.length !== 4 ||
          !Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) {
        throw new Error(`Question ${i + 1} was incomplete. Please generate again.`);
      }
      return {
        question: String(q.question),
        options: q.options.map(String),
        answerIndex: q.answerIndex,
        explanation: String(q.explanation || "Review this concept and try another question."),
        hint: String(q.hint || "Look for the key concept in the question."),
        skill: String(q.skill || "Core concepts")
      };
    });
    res.json({ title: parsed.title || `${topic} Mission`, topic, difficulty, questions, source: "Gemini 2.5 Flash" });
  } catch (error) {
    console.error("Quiz generation failed:", error);
    res.status(500).json({ error: error.message || "Could not generate your quiz." });
  }
});

app.post("/api/coach", async (req, res) => {
  try {
    const { topic, score, total, weakSkills = [] } = req.body || {};
    if (!ai) return res.status(503).json({ error: "Gemini is not configured." });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Act as a concise, kind study coach. Topic: ${topic}. Score: ${score}/${total}. Skills to revisit: ${weakSkills.join(", ") || "none"}.
Give: one sentence celebrating or acknowledging performance, 3 specific next steps, and one mini practice task. Be practical and encouraging. Keep under 130 words.`
    });
    res.json({ coach: response.text || "Review your missed concepts and try another mission." });
  } catch (error) {
    console.error("Coach failed:", error);
    res.status(500).json({ error: "The AI coach is unavailable right now." });
  }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, "0.0.0.0", () => console.log(`Brainincs running on port ${PORT}`));
