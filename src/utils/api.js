// One small wrapper around fetch(): adds the login token, parses JSON and
// turns failures into readable errors.

const BASE = import.meta.env.VITE_API_URL || "https://ai-study-planner-c1vk.onrender.com";
const TOKEN_KEY = "asp_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api(path, { method = "GET", body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Could not reach the server. Check your internet connection and try again.", 0, "NETWORK");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // A bad/expired token on a protected call means the user must log in again.
    if (response.status === 401 && auth && token) {
      window.dispatchEvent(new CustomEvent("asp:unauthorized"));
    }
    throw new ApiError(data.error || "Something went wrong.", response.status, data.code);
  }

  return data;
}
