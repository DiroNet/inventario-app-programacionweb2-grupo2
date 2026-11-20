import { Fragment, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, fecha, money } from "../api";
import { useAuth } from "../context/AuthContext";

export default function Ventas() {
  const { usuario } = useAuth();
  const esAdmin = usuario.rol === "admin";
  const [ventas, setVentas] = useState([]);
  const [abierta, setAbierta] = useState(null);
  const [error, setError] = useState("");

  const cargar = () => api("/ventas").then(setVentas).catch((e) => setError(e.message));
  useEffect(() => {
    cargar();
  }, []);

  const anular = async (v) => {
    if (!confirm(`¿Anular la venta #${v.id}? El stock se devolverá al inventario.`)) return;
    try {
      await api(`/ventas/${v.id}/anular`, { method: "POST" });
      cargar();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <>
      <div className="page-head">
        <h2>{esAdmin ? "Ventas" : "Mis compras"}</h2>
        {esAdmin && <Link className="btn primary" to="/admin/ventas/nueva">+ Nueva venta</Link>}
      </div>
      {error && <div className="alert error">{error}</div>}
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th><th>Fecha</th>{esAdmin && <th>Cliente</th>}<th>Productos</th><th>Total</th><th>Estado</th><th>Factura</th><th></th>
            </tr>
          </thead>
          <tbody>
            {ventas.map((v) => (
              <Fragment key={v.id}>
                <tr>
                  <td>{v.id}</td>
                  <td>{fecha(v.fecha)}</td>
                  {esAdmin && <td>{v.cliente.nombre}</td>}
                  <td>{v.detalles.reduce((s, d) => s + d.cantidad, 0)}</td>
                  <td><b>{money(v.total)}</b></td>
                  <td><span className={`badge ${v.estado === "pagada" ? "ok" : "danger"}`}>{v.estado}</span></td>
                  <td>{v.factura?.numero}</td>
                  <td className="acciones">
                    <button className="btn small" onClick={() => setAbierta(abierta === v.id ? null : v.id)}>
                      {abierta === v.id ? "Ocultar" : "Detalle"}
                    </button>
                    {esAdmin && v.estado === "pagada" && (
                      <button className="btn small danger" onClick={() => anular(v)}>Anular</button>
                    )}
                  </td>
                </tr>
                {abierta === v.id && (
                  <tr className="detalle">
                    <td colSpan={esAdmin ? 8 : 7}>
                      <table>
                        <thead><tr><th>Producto</th><th>Cant.</th><th>Precio</th><th>Subtotal</th></tr></thead>
                        <tbody>
                          {v.detalles.map((d) => (
                            <tr key={d.id}>
                              <td>{d.producto.nombre}</td><td>{d.cantidad}</td><td>{money(d.precio_unitario)}</td><td>{money(d.subtotal)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {ventas.length === 0 && (
              <tr><td colSpan={8} className="muted center">Sin ventas registradas</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
