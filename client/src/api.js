// In dev, Vite proxies /api to the Express server (see vite.config.js).
// In production, set VITE_API_URL to your backend's URL if it's a separate
// service, or leave it empty if the backend serves this built frontend itself.
const API_BASE = import.meta.env.VITE_API_URL || "";

async function handle(res) {
  let body = null;
  try {
    body = await res.json();
  } catch (e) {
    /* no body */
  }
  if (!res.ok) {
    const message = (body && body.error) || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return body;
}

export async function getContent() {
  const res = await fetch(`${API_BASE}/api/content`);
  return handle(res);
}

export async function saveContent(token, content) {
  const res = await fetch(`${API_BASE}/api/content`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(content),
  });
  return handle(res);
}

export async function login(password) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  return handle(res);
}

export async function changePassword(token, currentPassword, newPassword) {
  const res = await fetch(`${API_BASE}/api/auth/change-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  return handle(res);
}

export async function uploadImage(token, file) {
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`${API_BASE}/api/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const body = await handle(res);
  // Resolve relative /uploads/... URLs against API_BASE so <img> tags work
  // even when the frontend and backend are on different origins.
  return body.url.startsWith("http") ? body.url : `${API_BASE}${body.url}`;
}

export { API_BASE };
