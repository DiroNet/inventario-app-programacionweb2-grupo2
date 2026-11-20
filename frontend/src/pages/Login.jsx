import { useState } from "react";
import { Package } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { inicioDe, useAuth } from "../context/AuthContext";

export default function Login() {
  const { usuario, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  if (usuario) return <Navigate to={inicioDe(usuario)} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      const u = await login(form.email, form.password);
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
        <h1 className="ico center-flex"><Package size={32} /> Inventario</h1>
        <p className="muted">Inicia sesión para continuar</p>
        {error && <div className="alert error">{error}</div>}
        <label>
          Email
          <input type="email" required value={form.email} onChange={set("email")} autoFocus />
        </label>
        <label>
          Contraseña
          <input type="password" required value={form.password} onChange={set("password")} />
        </label>
        <button className="btn primary full" disabled={cargando}>
          {cargando ? "Ingresando..." : "Ingresar"}
        </button>
        <p className="small center">
          ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>
        </p>
        <div className="demo small">
          <b>Usuarios demo</b>
          <br />Admin: admin@inventario.com / admin123
          <br />Cliente: cliente@inventario.com / cliente123
        </div>
      </form>
    </div>
  );
}
