import axios from "axios";

const TOKEN_KEY = "resumeai_token";
const USER_KEY = "resumeai_user";
const EXPIRY_KEY = "resumeai_session_expires_at";
const SESSION_TTL_MS = 30 * 1000;

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(EXPIRY_KEY);
};

export const getToken = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  const expiresAt = Number(localStorage.getItem(EXPIRY_KEY) || 0);
  if (!token || !expiresAt || Date.now() >= expiresAt) {
    clearSession();
    return null;
  }
  return token;
};

export const getUser = () => {
  if (!getToken()) return null;
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    clearSession();
    return null;
  }
};

export const saveSession = ({ token, user }) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.setItem(EXPIRY_KEY, String(Date.now() + SESSION_TTL_MS));
};

const api = axios.create({
  baseURL: `${(import.meta.env.VITE_API_URL || "https://smart-resume-screener-ld8v.onrender.com").replace(/\\/$/, "")}/api`,
  timeout: 60000
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
