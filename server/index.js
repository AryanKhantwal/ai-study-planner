import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import helmet from "helmet";
import cors from "cors";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import dataRoutes from "./routes/data.js";
import { requireAuth } from "./middleware/auth.js";
import { errorHandler, notFoundApi } from "./middleware/errorHandler.js";

const app = express();
const PORT = Number(process.env.PORT || 8787);
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";
const API_KEY = process.env.GEMINI_API_KEY;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, "../dist");

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error("JWT_SECRET is missing or too short. Add a long random value to your .env file.");
  process.exit(1);
}

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'", "https://ai-study-planner-c1vk.onrender.com"],
      },
    },
  })
);

// Allow the Vercel frontend to communicate with the Render backend.
app.use(cors({
    origin: [
        "https://ai-study-planner-chi-umber.vercel.app",
        "https://ai-study-planner-hhxrfhz1a-aryan-kumar5.vercel.app",
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175"
    ]
}));

app.use(express.json({ limit: "200kb" }));

const requestBuckets = new Map();

function rateLimit(req, res, next) {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 15;
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const recent = (requestBuckets.get(key) || []).filter(
    (time) => now - time < windowMs
  );

  if (recent.length >= maxRequests) {
    return res.status(429).json({
      error: "Too many AI requests. Please wait a minute and try again.",
      code: "RATE_LIMITED",
    });
  }

  recent.push(now);
  requestBuckets.set(key, recent);
  next();
}

const responseSchema = {
  type: "object",
  properties: {
    isAcademic: {
      type: "boolean",
      description:
        "True when the question is related to learning, school, college, a course, an exam, an assignment, research, language learning, coding, or skill development.",
    },
    subject: {
      type: "string",
      description:
        "The most relevant academic subject or course area, such as Physics, Biology, History, English, Mathematics, DBMS, Cybersecurity, or General Studies.",
    },
    answer: {
      type: "string",
      description:
        "A clear tutor-style explanation in Markdown. Give the concept first, define important terms, and use an example where useful. Match the student's language when possible.",
    },
    keyPoints: {
      type: "array",
      items: { type: "string" },
      description:
        "Three to six concise revision points. Return an empty array for a non-academic request.",
    },
    solution: {
      type: ["string", "null"],
      description:
        "A complete worked solution in Markdown only when the question has a solvable answer, derivation, calculation, proof, code result, or assignment-style final response. Otherwise null. This is hidden until the learner requests it.",
    },
    followUps: {
      type: "array",
      items: { type: "string" },
      description:
        "Two or three short useful follow-up prompts a learner could ask next.",
    },
  },
  required: [
    "isAcademic",
    "subject",
    "answer",
    "keyPoints",
    "solution",
    "followUps",
  ],
};

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];

  return history
    .slice(-10)
    .map((item) => ({
      role: item?.role === "assistant" ? "assistant" : "user",
      text: String(
        item?.text || item?.answer || item?.explanation || ""
      ).slice(0, 2500),
    }))
    .filter((item) => item.text.trim());
}

function buildPrompt({ question, subject, history, action }) {
  const selectedSubject =
    subject && subject !== "All subjects"
      ? subject
      : "Automatically detect the subject";

  const conversation = sanitizeHistory(history)
    .map(
      (item) =>
        `${item.role === "assistant" ? "Tutor" : "Student"}: ${item.text}`
    )
    .join("\n\n");

  return `You are StudyMate AI, a patient and accurate academic tutor inside an AI Study Planner application.

SCOPE
- Help with ANY genuine academic subject or course, not only coding. This includes school and college science, mathematics, physics, chemistry, biology, social science, history, geography, economics, commerce, English, languages, computer science, BCA subjects, cybersecurity, DBMS, data science, assignments, exam preparation, research concepts, and practical skill-learning questions.
- Treat a question as academic whenever it can reasonably be part of a subject, course, syllabus, exam, assignment, research task, language-learning task, or skill-development lesson.
- Do not reject a question merely because it is outside the user's currently selected subjects.
- Politely decline clearly unrelated requests such as entertainment gossip, dating advice, shopping, casual chat, or requests with no learning purpose. In that case, briefly explain that this assistant is focused on study and learning.

TEACHING STYLE
- Answer the actual question first.
- Explain from simple to advanced in a student-friendly way.
- Use headings, bullets, formulas, examples, tables, or code blocks only when they genuinely help.
- For numerical, coding, proof, or assignment-style problems, explain the method first. Put the complete final worked solution in the separate solution field so the learner can reveal it later.
- For direct factual or conceptual questions, give a complete useful answer in the answer field; do not unnecessarily hide basic information.
- Match the student's language naturally. If they write Hinglish, you may explain in clear Hinglish. Keep technical terms accurate.
- Never invent citations, textbook pages, laws, statistics, or current facts. State uncertainty when necessary.

STUDENT CONTEXT
Selected subject: ${selectedSubject}
Requested action: ${action || "normal explanation"}

${conversation ? `RECENT CONVERSATION\n${conversation}\n\n` : ""}CURRENT QUESTION
${String(question).slice(0, 8000)}

Return only the structured response requested by the schema.`;
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(API_KEY),
    model: MODEL,
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/data", requireAuth, dataRoutes);

app.post("/api/tutor", requireAuth, rateLimit, async (req, res) => {
  const { question, subject, history, action } = req.body || {};
  const cleanedQuestion = String(question || "").trim();

  if (!cleanedQuestion) {
    return res.status(400).json({
      error: "Please enter a question.",
      code: "EMPTY_QUESTION",
    });
  }

  if (cleanedQuestion.length > 8000) {
    return res.status(400).json({
      error: "That question is too long. Please shorten it.",
      code: "QUESTION_TOO_LONG",
    });
  }

  if (!API_KEY) {
    return res.status(503).json({
      error:
        "Gemini is not configured yet. Add GEMINI_API_KEY to the .env file and restart the app.",
      code: "AI_NOT_CONFIGURED",
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY });

    const interaction = await ai.interactions.create({
      model: MODEL,
      input: buildPrompt({
        question: cleanedQuestion,
        subject,
        history,
        action,
      }),
      store: false,
      generation_config: {
        thinking_level: "low",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: responseSchema,
      },
    });

    const raw = interaction.output_text;
    const parsed = JSON.parse(raw);

    return res.json({
      isAcademic: Boolean(parsed.isAcademic),
      subject: String(parsed.subject || "General Studies"),
      answer: String(
        parsed.answer ||
          "I could not generate an explanation for that question."
      ),
      keyPoints: Array.isArray(parsed.keyPoints)
        ? parsed.keyPoints.map(String).slice(0, 8)
        : [],
      solution:
        parsed.solution == null ? null : String(parsed.solution),
      followUps: Array.isArray(parsed.followUps)
        ? parsed.followUps.map(String).slice(0, 4)
        : [],
      model: MODEL,
    });
  } catch (error) {
    console.error("Gemini request failed:", error);

    const message = String(error?.message || "");

    if (/api.?key|permission|unauth/i.test(message)) {
      return res.status(401).json({
        error:
          "The Gemini API key was rejected. Check the key in your .env file and restart the app.",
        code: "INVALID_API_KEY",
      });
    }

    if (/quota|rate.?limit|resource.?exhausted/i.test(message)) {
      return res.status(429).json({
        error:
          "The Gemini quota or rate limit was reached. Please try again later.",
        code: "AI_QUOTA_REACHED",
      });
    }

    return res.status(500).json({
      error:
        "The AI tutor could not answer right now. Please try again.",
      code: "AI_REQUEST_FAILED",
    });
  }
});

const quizSchema = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          question: { type: "string" },
          options: {
            type: "array",
            items: { type: "string" },
            description: "Exactly four answer options.",
          },
          answerIndex: {
            type: "integer",
            description: "Index (0-3) of the correct option.",
          },
          explanation: {
            type: "string",
            description:
              "One or two sentences on why the answer is correct.",
          },
        },
        required: [
          "question",
          "options",
          "answerIndex",
          "explanation",
        ],
      },
    },
  },
  required: ["questions"],
};

app.post("/api/quiz", requireAuth, rateLimit, async (req, res) => {
  const topic = String(req.body?.topic || "")
    .trim()
    .slice(0, 200);

  const subject = String(req.body?.subject || "")
    .trim()
    .slice(0, 80);

  const material = String(req.body?.material || "")
    .trim()
    .slice(0, 6000);

  const count = Math.min(
    10,
    Math.max(3, Number(req.body?.count) || 5)
  );

  if (!topic && !material) {
    return res.status(400).json({
      error:
        "Enter a topic or pick a note to quiz yourself on.",
      code: "EMPTY_TOPIC",
    });
  }

  if (!API_KEY) {
    return res.status(503).json({
      error: "Gemini is not configured yet.",
      code: "AI_NOT_CONFIGURED",
    });
  }

  const prompt = `Create a ${count}-question multiple-choice quiz for a student.
Subject: ${subject || "General"}
Topic: ${topic || "Based on the study material below"}
${
  material
    ? `Study material (base the questions on this):\n${material}\n`
    : ""
}
Rules: exactly four options per question, exactly one correct answer, questions of mixed difficulty, no trick questions, and a short explanation for each answer. Return only the structured response.`;

  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY });

    const interaction = await ai.interactions.create({
      model: MODEL,
      input: prompt,
      store: false,
      generation_config: {
        thinking_level: "low",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: quizSchema,
      },
    });

    const parsed = JSON.parse(interaction.output_text);

    const questions = (
      Array.isArray(parsed.questions) ? parsed.questions : []
    )
      .filter(
        (q) =>
          q &&
          typeof q.question === "string" &&
          Array.isArray(q.options) &&
          q.options.length === 4 &&
          Number.isInteger(q.answerIndex) &&
          q.answerIndex >= 0 &&
          q.answerIndex < 4
      )
      .slice(0, count)
      .map((q) => ({
        question: q.question,
        options: q.options.map(String),
        answerIndex: q.answerIndex,
        explanation: String(q.explanation || ""),
      }));

    if (questions.length === 0) {
      return res.status(502).json({
        error:
          "The AI could not make a quiz. Try a more specific topic.",
        code: "QUIZ_EMPTY",
      });
    }

    return res.json({ questions });
  } catch (error) {
    console.error("Quiz request failed:", error);

    const message = String(error?.message || "");

    if (/quota|rate.?limit|resource.?exhausted/i.test(message)) {
      return res.status(429).json({
        error: "The Gemini quota was reached. Try again later.",
        code: "AI_QUOTA_REACHED",
      });
    }

    return res.status(500).json({
      error:
        "Could not generate the quiz right now. Please try again.",
      code: "AI_REQUEST_FAILED",
    });
  }
});

app.use("/api", notFoundApi);

app.use(express.static(distPath));

app.use((req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

app.use(errorHandler);

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(
        `AI Study Planner server running on http://localhost:${PORT}`
      );

      console.log(
        API_KEY
          ? `Gemini enabled with ${MODEL}`
          : "Gemini disabled: add GEMINI_API_KEY to the .env file"
      );
    });
  })
  .catch((err) => {
    console.error(
      "Could not start the server:",
      err.message
    );
    process.exit(1);
  });