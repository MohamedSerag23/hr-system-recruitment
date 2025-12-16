const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3000";

export function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

export function setToken(token: string) {
  localStorage.setItem("access_token", token);
}

export function clearToken() {
  localStorage.removeItem("access_token");
}

type ApiOptions = RequestInit & { auth?: boolean };

export async function apiFetch(path: string, options: ApiOptions = {}) {
  const url = `${API_BASE}${path}`;
  const headers = new Headers(options.headers);

  // Default JSON
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  // Attach token if auth route
  const useAuth = options.auth !== false;
if (useAuth) {
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
}

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: options.credentials ?? "omit", // harmless even if you’re not using cookies
  });

  // Try parse JSON (even on errors)
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
      data = text; // keep raw text if it's not JSON
  }
  if (!res.ok) {
    let message = `Request failed: ${res.status} ${res.statusText}`;

    if (data?.message) {
      if (Array.isArray(data.message)) message = data.message[0];
      else if (typeof data.message === "string") message = data.message;
    } else if (typeof data === "string" && data.trim()) {
      message = data;
}

throw new Error(message);
  }

  return data;
  
}
export type AuthUser = {
  userId: string;
  email: string;
  role: string;
  employeeId?: string;
  departmentId?: string;
};

export function getUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("auth_user");
  return raw ? JSON.parse(raw) : null;
}

export function setUser(user: AuthUser) {
  localStorage.setItem("auth_user", JSON.stringify(user));
}

export function clearUser() {
  localStorage.removeItem("auth_user");
}
