import { getToken } from "./api";

function normalizeHistory(history) {
  return history
    .slice(-10)
    .map((entry) => {
      if (entry.role === "user") return { role: "user", text: entry.text };
      return { role: "assistant", text: entry.answer || entry.explanation || "" };
    })
    .filter((entry) => entry.text);
}

export async function getAIStatus() {
  try {
    const response = await fetch("/api/health");
    if (!response.ok) throw new Error("Health check failed");
    return await response.json();
  } catch {
    return { ok: false, aiConfigured: false, model: null };
  }
}

export async function getAIResponse({ question, subject, history = [], action = "normal explanation" }) {
  let response;

  try {
    response = await fetch("/api/tutor", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({
        question,
        subject,
        action,
        history: normalizeHistory(history),
      }),
    });
  } catch {
    const error = new Error("Could not connect to the AI server. Make sure you started the app with npm run dev.");
    error.code = "AI_SERVER_OFFLINE";
    throw error;
  }

  const data = await response.json().catch(() => ({}));

  if (response.status === 401) window.dispatchEvent(new CustomEvent("asp:unauthorized"));

  if (!response.ok) {
    const error = new Error(data.error || "The AI tutor could not answer right now.");
    error.code = data.code || "AI_REQUEST_FAILED";
    throw error;
  }

  return data;
}

export async function getQuiz({ topic, subject, material, count }) {
  let response;
  try {
    response = await fetch("/api/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ topic, subject, material, count }),
    });
  } catch {
    throw new Error("Could not connect to the server. Check your internet connection.");
  }
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) window.dispatchEvent(new CustomEvent("asp:unauthorized"));
  if (!response.ok) throw new Error(data.error || "Could not generate the quiz right now.");
  return data.questions;
}
