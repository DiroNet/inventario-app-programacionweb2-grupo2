import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, DollarSign, Package, Receipt, Users } from "lucide-react";
import { api, fecha, money } from "../../api";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/dashboard").then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert error">{error}</div>;
  if (!data) return <p className="muted">Cargando...</p>;

  const stats = [
    ["Productos activos", data.productos, "/admin/productos", Package],
    ["Clientes", data.clientes, "/admin/clientes", Users],
    ["Ventas pagadas", data.ventas, "/admin/ventas", Receipt],
    ["Ingresos", money(data.ingresos), "/admin/facturas", DollarSign],
  ];

  return (
    <>
      <div className="page-head"><h2>Dashboard</h2></div>
      <div className="stats">
        {stats.map(([label, valor, to, Icon]) => (
          <Link key={label} to={to} className="card stat">
            <span className="muted small ico"><Icon size={16} /> {label}</span>
            <strong>{valor}</strong>
          </Link>
        ))}
      </div>

      <div className="two-cols">
        <div className="card">
          <h3 className="ico"><AlertTriangle size={20} className="text-warn" /> Stock bajo</h3>
          {data.bajo_stock.length === 0 ? (
            <p className="muted small">Todo el inventario está sobre el mínimo.</p>
          ) : (
            <table>
              <thead><tr><th>Producto</th><th>Stock</th><th>Mínimo</th></tr></thead>
              <tbody>
                {data.bajo_stock.map((p) => (
                  <tr key={p.id}>
                    <td>{p.nombre}</td>
                    <td><span className={`badge ${p.stock === 0 ? "danger" : "warn"}`}>{p.stock}</span></td>
                    <td>{p.stock_minimo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Link className="small" to="/admin/inventario">Ir a inventario →</Link>
        </div>

        <div className="card">
          <h3 className="ico"><Receipt size={20} /> Últimas ventas</h3>
          {data.ultimas_ventas.length === 0 ? (
            <p className="muted small">Aún no hay ventas.</p>
          ) : (
            <table>
              <thead><tr><th>#</th><th>Cliente</th><th>Fecha</th><th>Total</th></tr></thead>
              <tbody>
                {data.ultimas_ventas.map((v) => (
                  <tr key={v.id}>
                    <td>{v.id}</td><td>{v.cliente.nombre}</td><td>{fecha(v.fecha)}</td>
                    <td>{money(v.total)} {v.estado === "anulada" && <span className="badge danger">anulada</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Link className="small" to="/admin/ventas">Ver todas →</Link>
        </div>
      </div>
    </>
  );
}
