import { getToken, api } from "./api";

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
    return await api("/api/health", { auth: false });
  } catch {
    return { ok: false, aiConfigured: false, model: null };
  }
}

export async function getAIResponse({ question, subject, history = [], action = "normal explanation" }) {
  try {
    const data = await api("/api/tutor", {
      method: "POST",
      body: {
        question,
        subject,
        action,
        history: normalizeHistory(history),
      },
    });
    return data;
  } catch (err) {
    if (err.status === 401) {
      window.dispatchEvent(new CustomEvent("asp:unauthorized"));
    }
    const error = new Error(err.message || "The AI tutor could not answer right now.");
    error.code = err.code || "AI_REQUEST_FAILED";
    throw error;
  }

return data;
  return data;
}

export async function getQuiz({ topic, subject, material, count }) {
  try {
    const data = await api("/api/quiz", {
      method: "POST",
      body: { topic, subject, material, count },
    });
    return data.questions;
  } catch (err) {
    if (err.status === 401) {
      window.dispatchEvent(new CustomEvent("asp:unauthorized"));
    }
    throw new Error(err.message || "Could not generate the quiz right now.");
  }
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) window.dispatchEvent(new CustomEvent("asp:unauthorized"));
  if (!response.ok) throw new Error(data.error || "Could not generate the quiz right now.");
  return data.questions;
}
