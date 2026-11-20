import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, inicioDe, useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Catalogo from "./pages/Catalogo";
import Ventas from "./pages/Ventas";
import Facturas from "./pages/Facturas";
import Dashboard from "./pages/admin/Dashboard";
import Productos from "./pages/admin/Productos";
import Inventario from "./pages/admin/Inventario";
import Clientes from "./pages/admin/Clientes";

function Protegida({ rol, children }) {
  const { usuario } = useAuth();
  if (!usuario) return <Navigate to="/login" replace />;
  if (rol && usuario.rol !== rol) return <Navigate to={inicioDe(usuario)} replace />;
  return children;
}

function Inicio() {
  const { usuario } = useAuth();
  return <Navigate to={usuario ? inicioDe(usuario) : "/login"} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Register />} />

          {/* Pantallas del Administrador */}
          <Route path="/admin" element={<Protegida rol="admin"><Layout /></Protegida>}>
            <Route index element={<Dashboard />} />
            <Route path="productos" element={<Productos />} />
            <Route path="inventario" element={<Inventario />} />
            <Route path="clientes" element={<Clientes />} />
            <Route path="ventas" element={<Ventas />} />
            <Route path="ventas/nueva" element={<Catalogo />} />
            <Route path="facturas" element={<Facturas />} />
          </Route>

          {/* Pantallas del Cliente */}
          <Route path="/tienda" element={<Protegida rol="cliente"><Layout /></Protegida>}>
            <Route index element={<Catalogo />} />
            <Route path="compras" element={<Ventas />} />
            <Route path="facturas" element={<Facturas />} />
          </Route>

          <Route path="*" element={<Inicio />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
