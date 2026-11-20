import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  FileText,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  ShoppingCart,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const MENUS = {
  admin: [
    ["/admin", "Dashboard", LayoutDashboard, true],
    ["/admin/productos", "Productos", Package],
    ["/admin/inventario", "Inventario", ArrowLeftRight],
    ["/admin/clientes", "Clientes", Users],
    ["/admin/ventas", "Ventas", Receipt],
    ["/admin/facturas", "Facturas", FileText],
  ],
  cliente: [
    ["/tienda", "Catálogo", ShoppingCart, true],
    ["/tienda/compras", "Mis compras", Receipt],
    ["/tienda/facturas", "Mis facturas", FileText],
  ],
};

export default function Layout() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();

  const salir = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand ico">
          <Package size={24} /> Inventario
        </div>
        <nav>
          {MENUS[usuario.rol].map(([to, label, Icon, end]) => (
            <NavLink key={to} to={to} end={end} className="ico">
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="user-box">
          <span className="small">{usuario.email}</span>
          <span className={`badge ${usuario.rol}`}>{usuario.rol}</span>
          <button className="btn ghost ico" onClick={salir}>
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
