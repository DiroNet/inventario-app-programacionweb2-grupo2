import { useEffect, useState } from "react";
import { api, fecha } from "../../api";

const INICIAL = { producto_id: "", tipo: "entrada", cantidad: 1, motivo: "" };
const COLOR = { entrada: "ok", salida: "danger", ajuste: "warn" };

export default function Inventario() {
  const [productos, setProductos] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [form, setForm] = useState(INICIAL);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const cargar = async () => {
    try {
      const [p, m] = await Promise.all([api("/productos?solo_activos=true"), api("/inventario")]);
      setProductos(p);
      setMovimientos(m);
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    cargar();
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const registrar = async (e) => {
    e.preventDefault();
    setError("");
    setOk("");
    try {
      await api("/inventario", {
        method: "POST",
        body: { ...form, producto_id: Number(form.producto_id), cantidad: Number(form.cantidad), motivo: form.motivo || null },
      });
      setOk("Movimiento registrado");
      setForm(INICIAL);
      cargar();
    } catch (err) {
      setError(err.message);
    }
  };

  const seleccionado = productos.find((p) => p.id === Number(form.producto_id));

  return (
    <>
      <div className="page-head"><h2>Inventario</h2></div>
      {error && <div className="alert error">{error}</div>}
      {ok && <div className="alert success">{ok}</div>}

      <div className="two-cols">
        <form className="card" onSubmit={registrar}>
          <h3>Registrar movimiento</h3>
          <label>
            Producto
            <select required value={form.producto_id} onChange={set("producto_id")}>
              <option value="">-- Seleccionar --</option>
              {productos.map((p) => <option key={p.id} value={p.id}>{p.codigo} · {p.nombre}</option>)}
            </select>
          </label>
          {seleccionado && <p className="small muted">Stock actual: <b>{seleccionado.stock}</b></p>}
          <div className="row">
            <label>
              Tipo
              <select value={form.tipo} onChange={set("tipo")}>
                <option value="entrada">Entrada (+)</option>
                <option value="salida">Salida (−)</option>
                <option value="ajuste">Ajuste (fijar stock)</option>
              </select>
            </label>
            <label>
              {form.tipo === "ajuste" ? "Nuevo stock" : "Cantidad"}
              <input type="number" min={form.tipo === "ajuste" ? 0 : 1} required value={form.cantidad} onChange={set("cantidad")} />
            </label>
          </div>
          <label>Motivo<input placeholder="Compra a proveedor, daño, conteo físico..." value={form.motivo} onChange={set("motivo")} /></label>
          <button className="btn primary full">Registrar</button>
        </form>

        <div className="card table-wrap">
          <h3>Stock actual</h3>
          <table>
            <thead><tr><th>Producto</th><th>Stock</th><th>Mínimo</th></tr></thead>
            <tbody>
              {productos.map((p) => (
                <tr key={p.id}>
                  <td>{p.nombre}</td>
                  <td><span className={`badge ${p.stock === 0 ? "danger" : p.stock <= p.stock_minimo ? "warn" : "ok"}`}>{p.stock}</span></td>
                  <td>{p.stock_minimo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card table-wrap">
        <h3>Historial de movimientos</h3>
        <table>
          <thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th>Cantidad</th><th>Motivo</th></tr></thead>
          <tbody>
            {movimientos.map((m) => (
              <tr key={m.id}>
                <td>{fecha(m.fecha)}</td>
                <td>{m.producto.nombre}</td>
                <td><span className={`badge ${COLOR[m.tipo]}`}>{m.tipo}</span></td>
                <td>{m.cantidad}</td>
                <td>{m.motivo}</td>
              </tr>
            ))}
            {movimientos.length === 0 && <tr><td colSpan={5} className="muted center">Sin movimientos</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
