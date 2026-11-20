import { useEffect, useState } from "react";
import { api, money } from "../../api";
import Modal from "../../components/Modal";

const VACIO = { codigo: "", nombre: "", descripcion: "", precio: "", stock: 0, stock_minimo: 5, activo: true };

export default function Productos() {
  const [productos, setProductos] = useState([]);
  const [form, setForm] = useState(null); // null = modal cerrado
  const [filtro, setFiltro] = useState("");
  const [error, setError] = useState("");
  const [errorForm, setErrorForm] = useState("");

  const cargar = () => api("/productos").then(setProductos).catch((e) => setError(e.message));
  useEffect(() => {
    cargar();
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const abrir = (p) => {
    setErrorForm("");
    setForm(p ? { ...p, descripcion: p.descripcion || "" } : VACIO);
  };

  const guardar = async (e) => {
    e.preventDefault();
    setErrorForm("");
    const body = {
      codigo: form.codigo,
      nombre: form.nombre,
      descripcion: form.descripcion || null,
      precio: Number(form.precio),
      stock_minimo: Number(form.stock_minimo),
      activo: form.activo,
      ...(form.id ? {} : { stock: Number(form.stock) }),
    };
    try {
      if (form.id) await api(`/productos/${form.id}`, { method: "PUT", body });
      else await api("/productos", { method: "POST", body });
      setForm(null);
      cargar();
    } catch (err) {
      setErrorForm(err.message);
    }
  };

  const desactivar = async (p) => {
    if (!confirm(`¿Desactivar "${p.nombre}"? Ya no aparecerá en el catálogo.`)) return;
    await api(`/productos/${p.id}`, { method: "DELETE" }).catch((e) => setError(e.message));
    cargar();
  };

  const lista = productos.filter((p) => (p.nombre + p.codigo).toLowerCase().includes(filtro.toLowerCase()));

  return (
    <>
      <div className="page-head">
        <h2>Productos</h2>
        <div className="actions">
          <input className="search" placeholder="Buscar..." value={filtro} onChange={(e) => setFiltro(e.target.value)} />
          <button className="btn primary" onClick={() => abrir(null)}>+ Nuevo producto</button>
        </div>
      </div>
      {error && <div className="alert error">{error}</div>}

      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>Código</th><th>Nombre</th><th>Precio</th><th>Stock</th><th>Mínimo</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            {lista.map((p) => (
              <tr key={p.id} className={p.activo ? "" : "inactivo"}>
                <td>{p.codigo}</td>
                <td><b>{p.nombre}</b><div className="small muted">{p.descripcion}</div></td>
                <td>{money(p.precio)}</td>
                <td><span className={`badge ${p.stock === 0 ? "danger" : p.stock <= p.stock_minimo ? "warn" : "ok"}`}>{p.stock}</span></td>
                <td>{p.stock_minimo}</td>
                <td>{p.activo ? "Activo" : "Inactivo"}</td>
                <td className="acciones">
                  <button className="btn small" onClick={() => abrir(p)}>Editar</button>
                  {p.activo && <button className="btn small danger" onClick={() => desactivar(p)}>Desactivar</button>}
                </td>
              </tr>
            ))}
            {lista.length === 0 && <tr><td colSpan={7} className="muted center">Sin productos</td></tr>}
          </tbody>
        </table>
      </div>

      {form && (
        <Modal titulo={form.id ? "Editar producto" : "Nuevo producto"} onClose={() => setForm(null)}>
          <form onSubmit={guardar}>
            {errorForm && <div className="alert error">{errorForm}</div>}
            <div className="row">
              <label>Código<input required value={form.codigo} onChange={set("codigo")} /></label>
              <label>Precio<input type="number" step="0.01" min="0.01" required value={form.precio} onChange={set("precio")} /></label>
            </div>
            <label>Nombre<input required value={form.nombre} onChange={set("nombre")} /></label>
            <label>Descripción<textarea rows={2} value={form.descripcion} onChange={set("descripcion")} /></label>
            <div className="row">
              {!form.id && <label>Stock inicial<input type="number" min="0" value={form.stock} onChange={set("stock")} /></label>}
              <label>Stock mínimo<input type="number" min="0" value={form.stock_minimo} onChange={set("stock_minimo")} /></label>
            </div>
            {form.id && <p className="small muted">El stock se modifica desde la pantalla de Inventario.</p>}
            <label className="check"><input type="checkbox" checked={form.activo} onChange={set("activo")} /> Activo</label>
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
