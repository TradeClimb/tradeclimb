import axios from "axios";

/**
 * Cliente del API. El token es el JWT de Investments-Manager: llega por
 * localStorage (suelto) o por postMessage desde la app anfitriona (embebido).
 */
const TOKEN_KEY = "tc_token";

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

api.interceptors.request.use((config) => {
  let token = null;
  try { token = localStorage.getItem(TOKEN_KEY); } catch { /* sin storage */ }
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

window.addEventListener("message", (e) => {
  const allowed = (import.meta.env.VITE_HOST_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!allowed.includes(e.origin)) return;
  if (e.data?.type === "tc:token" && typeof e.data.token === "string") {
    try { localStorage.setItem(TOKEN_KEY, e.data.token); } catch { /* sin storage */ }
  }
});

export const errorText = (e) => e?.response?.data?.error || e?.message || "Error desconocido";

export const get = (url, params) => api.get(url, { params }).then((r) => r.data);
export const post = (url, body) => api.post(url, body).then((r) => r.data);
export const put = (url, body) => api.put(url, body).then((r) => r.data);
export const del = (url) => api.delete(url).then((r) => r.data);
