const AI_PROVIDER = (process.env.AI_PROVIDER || "openai").toLowerCase();
const OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434/api/chat";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3.2:3b";
const OPENAI_URL = "https://api.openai.com/v1/responses";

function outputText(response) {
  return response.output?.flatMap((item) => item.content || [])
    .filter((content) => content.type === "output_text")
    .map((content) => content.text).join("") || "";
}

// Strip ```json ... ``` fences and any stray text small local models sometimes add
function extractJson(raw) {
  const cleaned = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  const candidate = firstBrace !== -1 && lastBrace !== -1 ? cleaned.slice(firstBrace, lastBrace + 1) : cleaned;
  return JSON.parse(candidate);
}

async function callOllama({ instructions, input }) {
  let response;
  try {
    response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        format: "json",
        messages: [
          { role: "system", content: `${instructions}\n\nRespond with ONLY valid JSON matching the requested shape. No markdown, no code fences, no commentary.` },
          { role: "user", content: input }
        ]
      })
    });
  } catch (err) {
    const error = new Error(
      `Could not reach Ollama at ${OLLAMA_URL}. Make sure Ollama is running (\`ollama serve\`) and the model is pulled (\`ollama pull ${OLLAMA_MODEL}\`).`
    );
    error.status = 503;
    throw error;
  }

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    const error = new Error(`Ollama returned an error (${response.status}): ${text || "unknown error"}`);
    error.status = 502;
    throw error;
  }

  const body = await response.json();
  const content = body.message?.content || "";
  try {
    return extractJson(content);
  } catch {
    const error = new Error("The local AI model returned an invalid response. Try again, or use a larger/instruct-tuned model.");
    error.status = 502;
    throw error;
  }
}

async function callOpenAI({ instructions, input, schemaName, schema }) {
  if (!process.env.OPENAI_API_KEY) {
    const error = new Error("OPENAI_API_KEY is not configured on the server.");
    error.status = 503;
    throw error;
  }
  const response = await fetch(OPENAI_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini", instructions, input,
      text: { format: { type: "json_schema", name: schemaName, strict: true, schema } }
    })
  });
  const body = await response.json();
  if (!response.ok) {
    const error = new Error(body.error?.message || "The AI service could not complete the request.");
    error.status = response.status;
    throw error;
  }
  try {
    return JSON.parse(outputText(body));
  } catch {
    throw new Error("The AI returned an invalid response. Please try again.");
  }
}

function createJsonResponse(args) {
  return AI_PROVIDER === "ollama" ? callOllama(args) : callOpenAI(args);
}

export function isAiConfigured() {
  return AI_PROVIDER === "ollama" || Boolean(process.env.OPENAI_API_KEY);
}

const quizSchema = { type: "object", additionalProperties: false, required: ["title", "questions"], properties: {
  title: { type: "string" }, questions: { type: "array", items: { type: "object", additionalProperties: false,
    required: ["question", "options", "correctAnswer", "explanation", "topic", "difficulty"], properties: {
      question: { type: "string" }, options: { type: "array", items: { type: "string" } }, correctAnswer: { type: "integer", minimum: 0, maximum: 3 },
      explanation: { type: "string" }, topic: { type: "string" }, difficulty: { type: "string", enum: ["easy", "medium", "hard"] }
    } } }
} };

export function generateQuiz(studyContext, count, difficulty) {
  return createJsonResponse({
    instructions: `You are a careful study quiz generator. Only test concepts present in the supplied study history. Create exactly four options per question, with "correctAnswer" as the 0-based index of the correct option. Do not invent study topics. Keep explanations short and educational. Return JSON with this exact shape: {"title": string, "questions": [{"question": string, "options": [string, string, string, string], "correctAnswer": number, "explanation": string, "topic": string, "difficulty": "easy"|"medium"|"hard"}]}.`,
    input: `Study history:\n${JSON.stringify(studyContext)}\n\nCreate ${count} ${difficulty} multiple-choice questions.`, schemaName: "study_quiz", schema: quizSchema
  });
}

export function answerStudyQuestion(studyContext, question) {
  return createJsonResponse({
    instructions: `You are a concise, encouraging study coach. Answer accurately. Use history only for personalization and say when it lacks enough detail. Do not claim a learner studied a topic unless it appears in the history. Return JSON with this exact shape: {"answer": string, "nextStep": string}.`,
    input: `Study history:\n${JSON.stringify(studyContext)}\n\nLearner question: ${question}`, schemaName: "study_answer",
    schema: { type: "object", additionalProperties: false, required: ["answer", "nextStep"], properties: { answer: { type: "string" }, nextStep: { type: "string" } } }
  });
}

export function explainRecommendations(summary, recommendations) {
  return createJsonResponse({
    instructions: `You are a supportive academic coach. Turn these data-backed recommendations into a brief actionable plan. Do not diagnose the learner. Return JSON with this exact shape: {"overview": string, "plan": [string]}.`,
    input: `Study summary: ${JSON.stringify(summary)}\nRecommendations: ${JSON.stringify(recommendations)}`, schemaName: "study_plan",
    schema: { type: "object", additionalProperties: false, required: ["overview", "plan"], properties: { overview: { type: "string" }, plan: { type: "array", items: { type: "string" } } } }
  });
}
