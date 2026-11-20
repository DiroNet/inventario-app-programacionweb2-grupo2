const BASE = import.meta.env.VITE_API_URL || "/api";

/** fetch con token JWT y manejo de errores de FastAPI */
export async function api(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem("token");
  const res = await fetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && token) {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    window.location.href = "/login";
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    let msg = data?.detail;
    if (Array.isArray(msg)) msg = msg.map((d) => `${d.loc?.at(-1)}: ${d.msg}`).join(" · ");
    throw new Error(msg || `Error ${res.status}`);
  }
  return data;
}

export const money = (n) =>
  "$" + Number(n || 0).toLocaleString("es", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fecha = (s) => new Date(s).toLocaleString("es", { dateStyle: "short", timeStyle: "short" });
