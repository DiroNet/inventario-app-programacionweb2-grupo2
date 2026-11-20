import { useEffect, useState } from "react";
import { api } from "../../api";
import Modal from "../../components/Modal";

const VACIO = { nombre: "", documento: "", email: "", telefono: "", direccion: "" };

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [form, setForm] = useState(null);
  const [filtro, setFiltro] = useState("");
  const [error, setError] = useState("");
  const [errorForm, setErrorForm] = useState("");

  const cargar = () => api("/clientes").then(setClientes).catch((e) => setError(e.message));
  useEffect(() => {
    cargar();
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const abrir = (c) => {
    setErrorForm("");
    setForm(c ? { ...c, telefono: c.telefono || "", direccion: c.direccion || "" } : VACIO);
  };

  const guardar = async (e) => {
    e.preventDefault();
    setErrorForm("");
    const body = {
      nombre: form.nombre,
      documento: form.documento,
      email: form.email,
      telefono: form.telefono || null,
      direccion: form.direccion || null,
    };
    try {
      if (form.id) await api(`/clientes/${form.id}`, { method: "PUT", body });
      else await api("/clientes", { method: "POST", body });
      setForm(null);
      cargar();
    } catch (err) {
      setErrorForm(err.message);
    }
  };

  const eliminar = async (c) => {
    if (!confirm(`¿Eliminar a ${c.nombre}?`)) return;
    setError("");
    try {
      await api(`/clientes/${c.id}`, { method: "DELETE" });
      cargar();
    } catch (e) {
      setError(e.message);
    }
  };

  const lista = clientes.filter((c) => (c.nombre + c.documento + c.email).toLowerCase().includes(filtro.toLowerCase()));

  return (
    <>
      <div className="page-head">
        <h2>Clientes</h2>
        <div className="actions">
          <input className="search" placeholder="Buscar..." value={filtro} onChange={(e) => setFiltro(e.target.value)} />
          <button className="btn primary" onClick={() => abrir(null)}>+ Nuevo cliente</button>
        </div>
      </div>
      {error && <div className="alert error">{error}</div>}

      <div className="card table-wrap">
        <table>
          <thead><tr><th>Nombre</th><th>Documento</th><th>Email</th><th>Teléfono</th><th>Dirección</th><th></th></tr></thead>
          <tbody>
            {lista.map((c) => (
              <tr key={c.id}>
                <td><b>{c.nombre}</b></td>
                <td>{c.documento}</td>
                <td>{c.email}</td>
                <td>{c.telefono}</td>
                <td>{c.direccion}</td>
                <td className="acciones">
                  <button className="btn small" onClick={() => abrir(c)}>Editar</button>
                  <button className="btn small danger" onClick={() => eliminar(c)}>Eliminar</button>
                </td>
              </tr>
            ))}
            {lista.length === 0 && <tr><td colSpan={6} className="muted center">Sin clientes</td></tr>}
          </tbody>
        </table>
      </div>

      {form && (
        <Modal titulo={form.id ? "Editar cliente" : "Nuevo cliente"} onClose={() => setForm(null)}>
          <form onSubmit={guardar}>
            {errorForm && <div className="alert error">{errorForm}</div>}
            <label>Nombre<input required minLength={2} value={form.nombre} onChange={set("nombre")} /></label>
            <div className="row">
              <label>Documento<input required minLength={3} value={form.documento} onChange={set("documento")} /></label>
              <label>Email<input type="email" required value={form.email} onChange={set("email")} /></label>
            </div>
            <div className="row">
              <label>Teléfono<input value={form.telefono} onChange={set("telefono")} /></label>
              <label>Dirección<input value={form.direccion} onChange={set("direccion")} /></label>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setForm(null)}>Cancelar</button>
              <button className="btn primary">Guardar</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
