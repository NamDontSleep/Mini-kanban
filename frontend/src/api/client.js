const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const TOKEN_KEY = "taskflow_access_token";

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

function extractErrorMessage(data, fallback) {
  if (!data) return fallback;
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    const first = data.detail[0];
    return first?.msg || fallback;
  }
  return fallback;
}

async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng hoặc Backend.");
  }

  if (response.status === 204) {
    return null;
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json().catch(() => null);
  }

  if (!response.ok) {
    if (response.status === 401 && auth && unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw new Error(
      extractErrorMessage(data, `Yêu cầu thất bại (mã lỗi ${response.status}).`)
    );
  }

  return data;
}

export const api = {
  // Auth
  register: (payload) =>
    request("/api/auth/register", { method: "POST", body: payload, auth: false }),
  login: (payload) =>
    request("/api/auth/login", { method: "POST", body: payload, auth: false }),
  getMe: () => request("/api/auth/me"),

  // Boards
  listBoards: () => request("/api/boards"),
  createBoard: (payload) => request("/api/boards", { method: "POST", body: payload }),
  getBoard: (boardId) => request(`/api/boards/${boardId}`),
  updateBoard: (boardId, payload) =>
    request(`/api/boards/${boardId}`, { method: "PATCH", body: payload }),
  deleteBoard: (boardId) =>
    request(`/api/boards/${boardId}`, { method: "DELETE" }),

  // Tasks
  createTask: (boardId, payload) =>
    request(`/api/boards/${boardId}/tasks`, { method: "POST", body: payload }),
  updateTask: (taskId, payload) =>
    request(`/api/tasks/${taskId}`, { method: "PATCH", body: payload }),
  moveTask: (taskId, payload) =>
    request(`/api/tasks/${taskId}/move`, { method: "PATCH", body: payload }),
  deleteTask: (taskId) => request(`/api/tasks/${taskId}`, { method: "DELETE" }),
};
