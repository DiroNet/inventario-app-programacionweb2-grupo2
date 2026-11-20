import { createContext, useContext, useState } from "react";
import { api } from "../api";

const AuthContext = createContext(null);

function leerUsuario() {
  try {
    return JSON.parse(localStorage.getItem("usuario"));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(leerUsuario);

  const guardar = (data) => {
    localStorage.setItem("token", data.access_token);
    localStorage.setItem("usuario", JSON.stringify(data.usuario));
    setUsuario(data.usuario);
    return data.usuario;
  };

  const login = async (email, password) =>
    guardar(await api("/auth/login", { method: "POST", body: { email, password } }));

  const register = async (form) => guardar(await api("/auth/register", { method: "POST", body: form }));

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    setUsuario(null);
  };

  return <AuthContext.Provider value={{ usuario, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
export const inicioDe = (usuario) => (usuario?.rol === "admin" ? "/admin" : "/tienda");
