import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { inicioDe, useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ nombre: "", documento: "", email: "", telefono: "", direccion: "", password: "" });
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      const u = await register({ ...form, telefono: form.telefono || null, direccion: form.direccion || null });
      navigate(inicioDe(u));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={enviar}>
        <h1>Crear cuenta</h1>
        <p className="muted">Regístrate como cliente</p>
        {error && <div className="alert error">{error}</div>}
        <label>Nombre completo<input required minLength={2} value={form.nombre} onChange={set("nombre")} /></label>
        <label>Documento<input required minLength={3} value={form.documento} onChange={set("documento")} /></label>
        <label>Email<input type="email" required value={form.email} onChange={set("email")} /></label>
        <div className="row">
          <label>Teléfono<input value={form.telefono} onChange={set("telefono")} /></label>
          <label>Dirección<input value={form.direccion} onChange={set("direccion")} /></label>
        </div>
        <label>Contraseña<input type="password" required minLength={6} value={form.password} onChange={set("password")} /></label>
        <button className="btn primary full" disabled={cargando}>{cargando ? "Creando..." : "Registrarme"}</button>
        <p className="small center">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
      </form>
    </div>
  );
}
