import { useEffect, useState } from "react";
import { Eye, Package, Printer } from "lucide-react";
import { api, fecha, money } from "../api";
import { useAuth } from "../context/AuthContext";
import Modal from "../components/Modal";

export default function Facturas() {
  const { usuario } = useAuth();
  const esAdmin = usuario.rol === "admin";
  const [facturas, setFacturas] = useState([]);
  const [sel, setSel] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/facturas").then(setFacturas).catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <div className="page-head">
        <h2>{esAdmin ? "Facturas" : "Mis facturas"}</h2>
      </div>
      {error && <div className="alert error">{error}</div>}
      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>Número</th><th>Fecha</th>{esAdmin && <th>Cliente</th>}<th>Subtotal</th><th>IVA</th><th>Total</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            {facturas.map((f) => (
              <tr key={f.id}>
                <td><b>{f.numero}</b></td>
                <td>{fecha(f.fecha)}</td>
                {esAdmin && <td>{f.venta.cliente.nombre}</td>}
                <td>{money(f.subtotal)}</td>
                <td>{money(f.impuesto)}</td>
                <td><b>{money(f.total)}</b></td>
                <td><span className={`badge ${f.venta.estado === "pagada" ? "ok" : "danger"}`}>{f.venta.estado}</span></td>
                <td><button className="btn small" onClick={() => setSel(f)}><Eye size={14} /> Ver</button></td>
              </tr>
            ))}
            {facturas.length === 0 && <tr><td colSpan={8} className="muted center">Sin facturas</td></tr>}
          </tbody>
        </table>
      </div>

      {sel && (
        <Modal titulo={`Factura ${sel.numero}`} onClose={() => setSel(null)} ancho="680px">
          <div className="print-area factura">
            <div className="factura-head">
              <div>
                <h2 className="ico"><Package size={26} /> Inventario S.A.S.</h2>
                <p className="small muted">Factura de venta</p>
              </div>
              <div className="right">
                <h3>{sel.numero}</h3>
                <p className="small">{fecha(sel.fecha)}</p>
                {sel.venta.estado === "anulada" && <span className="badge danger">ANULADA</span>}
              </div>
            </div>
            <p><b>Cliente:</b> {sel.venta.cliente.nombre} · <b>Doc:</b> {sel.venta.cliente.documento}</p>
            <table>
              <thead><tr><th>Código</th><th>Producto</th><th>Cant.</th><th>Precio</th><th>Subtotal</th></tr></thead>
              <tbody>
                {sel.venta.detalles.map((d) => (
                  <tr key={d.id}>
                    <td>{d.producto.codigo}</td><td>{d.producto.nombre}</td><td>{d.cantidad}</td>
                    <td>{money(d.precio_unitario)}</td><td>{money(d.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="totales">
              <div><span>Subtotal</span><span>{money(sel.subtotal)}</span></div>
              <div><span>IVA</span><span>{money(sel.impuesto)}</span></div>
              <div className="total"><span>Total</span><span>{money(sel.total)}</span></div>
            </div>
          </div>
          <div className="modal-actions">
            <button className="btn primary" onClick={() => window.print()}><Printer size={16} /> Imprimir</button>
          </div>
        </Modal>
      )}
    </>
  );
}
