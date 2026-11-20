import { useEffect, useState } from "react";
import { CheckCircle2, Minus, Plus, ShoppingCart } from "lucide-react";
import { api, money } from "../api";
import { useAuth } from "../context/AuthContext";

/** Catálogo + carrito. Cliente: compra para sí mismo. Admin: registra venta eligiendo cliente. */
export default function Catalogo() {
  const { usuario } = useAuth();
  const esAdmin = usuario.rol === "admin";
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [clienteId, setClienteId] = useState("");
  const [carrito, setCarrito] = useState({}); // { productoId: cantidad }
  const [iva, setIva] = useState(0);
  const [busqueda, setBusqueda] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [enviando, setEnviando] = useState(false);

  const cargarProductos = () => api("/productos?solo_activos=true").then(setProductos).catch((e) => setError(e.message));

  useEffect(() => {
    cargarProductos();
    api("/config").then((c) => setIva(c.iva));
    if (esAdmin) api("/clientes").then(setClientes);
  }, [esAdmin]);

  const cambiar = (p, cantidad) =>
    setCarrito((c) => {
      const n = { ...c };
      if (cantidad <= 0) delete n[p.id];
      else n[p.id] = Math.min(cantidad, p.stock);
      return n;
    });

  const items = Object.entries(carrito)
    .map(([id, cantidad]) => ({ producto: productos.find((p) => p.id === Number(id)), cantidad }))
    .filter((i) => i.producto);
  const subtotal = items.reduce((s, i) => s + i.producto.precio * i.cantidad, 0);
  const impuesto = subtotal * iva;

  const confirmar = async () => {
    setError("");
    setOk("");
    if (esAdmin && !clienteId) return setError("Selecciona un cliente");
    setEnviando(true);
    try {
      const venta = await api("/ventas", {
        method: "POST",
        body: {
          cliente_id: esAdmin ? Number(clienteId) : null,
          items: items.map((i) => ({ producto_id: i.producto.id, cantidad: i.cantidad })),
        },
      });
      setCarrito({});
      setOk(`Venta #${venta.id} registrada · Factura ${venta.factura?.numero} · Total ${money(venta.total)}`);
      cargarProductos();
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  };

  const visibles = productos.filter((p) => (p.nombre + p.codigo).toLowerCase().includes(busqueda.toLowerCase()));

  return (
    <>
      <div className="page-head">
        <h2>{esAdmin ? "Nueva venta" : "Catálogo de productos"}</h2>
        <input className="search" placeholder="Buscar producto..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </div>
      {error && <div className="alert error">{error}</div>}
      {ok && <div className="alert success ico"><CheckCircle2 size={18} /> {ok}</div>}

      <div className="catalogo">
        <div className="grid-productos">
          {visibles.map((p) => {
            const enCarrito = carrito[p.id] || 0;
            return (
              <div key={p.id} className="card producto">
                <span className="muted small">{p.codigo}</span>
                <h4>{p.nombre}</h4>
                <p className="small muted">{p.descripcion}</p>
                <div className="precio">{money(p.precio)}</div>
                <span className={`badge ${p.stock === 0 ? "danger" : p.stock <= p.stock_minimo ? "warn" : "ok"}`}>
                  {p.stock === 0 ? "Agotado" : `${p.stock} disponibles`}
                </span>
                <button className="btn primary full" disabled={enCarrito >= p.stock} onClick={() => cambiar(p, enCarrito + 1)}>
                  {enCarrito ? `Agregar (${enCarrito})` : "Agregar"}
                </button>
              </div>
            );
          })}
          {visibles.length === 0 && <p className="muted">No hay productos.</p>}
        </div>

        <aside className="card carrito">
          <h3 className="ico"><ShoppingCart size={20} /> Carrito</h3>
          {esAdmin && (
            <label>
              Cliente
              <select value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
                <option value="">-- Seleccionar --</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre} ({c.documento})</option>
                ))}
              </select>
            </label>
          )}
          {items.length === 0 ? (
            <p className="muted small">Agrega productos del catálogo.</p>
          ) : (
            <ul className="items">
              {items.map(({ producto: p, cantidad }) => (
                <li key={p.id}>
                  <div>
                    <b>{p.nombre}</b>
                    <div className="small muted">{money(p.precio)} c/u</div>
                  </div>
                  <div className="qty">
                    <button onClick={() => cambiar(p, cantidad - 1)} aria-label="Quitar"><Minus size={14} /></button>
                    <span>{cantidad}</span>
                    <button onClick={() => cambiar(p, cantidad + 1)} disabled={cantidad >= p.stock} aria-label="Agregar"><Plus size={14} /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="totales">
            <div><span>Subtotal</span><span>{money(subtotal)}</span></div>
            <div><span>IVA ({Math.round(iva * 100)}%)</span><span>{money(impuesto)}</span></div>
            <div className="total"><span>Total</span><span>{money(subtotal + impuesto)}</span></div>
          </div>
          <button className="btn primary full" disabled={!items.length || enviando} onClick={confirmar}>
            {enviando ? "Procesando..." : esAdmin ? "Registrar venta" : "Comprar"}
          </button>
        </aside>
      </div>
    </>
  );
}
