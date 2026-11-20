# Sistema de Inventario — React + Python + MySQL

Proyecto de Programación Web 2 (Grupo 2). Ejercicio clásico de inventario con **frontend**, **backend** y **base de datos** en contenedores Docker.

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 + Vite + React Router |
| Backend | Python 3.12 + FastAPI + SQLAlchemy 2 + JWT |
| Base de datos | MySQL 8 |
| Infraestructura | Docker + Docker Compose (Nginx sirve el front) |

## Requisitos cubiertos

- **Repo GitHub** + **Docker** (`docker-compose.yml` levanta todo).
- **2+ pantallas**: Login, Registro, Dashboard, Productos, Inventario, Clientes, Ventas, Nueva venta, Facturas, Catálogo, Mis compras, Mis facturas.
- **4+ entidades**: Usuario, Cliente, Producto, Inventario (movimientos), Venta, DetalleVenta, Factura.
- **Roles**: **Admin** (gestiona todo) y **Cliente** (compra y ve sus facturas).

## Modelo de datos

```mermaid
erDiagram
    USUARIOS ||--o| CLIENTES : "tiene"
    CLIENTES ||--o{ VENTAS : "realiza"
    VENTAS ||--|{ DETALLE_VENTA : "contiene"
    PRODUCTOS ||--o{ DETALLE_VENTA : "se vende en"
    PRODUCTOS ||--o{ INVENTARIO : "movimientos"
    VENTAS ||--|| FACTURAS : "genera"

    USUARIOS {
        int id PK
        string email
        string rol "admin | cliente"
    }
    CLIENTES {
        int id PK
        string nombre
        string documento
        int usuario_id FK
    }
    PRODUCTOS {
        int id PK
        string codigo
        string nombre
        decimal precio
        int stock
        int stock_minimo
    }
    INVENTARIO {
        int id PK
        int producto_id FK
        string tipo "entrada | salida | ajuste"
        int cantidad
    }
    VENTAS {
        int id PK
        int cliente_id FK
        decimal total
        string estado "pagada | anulada"
    }
    DETALLE_VENTA {
        int id PK
        int venta_id FK
        int producto_id FK
        int cantidad
    }
    FACTURAS {
        int id PK
        string numero
        int venta_id FK
        decimal total
    }
```

**Reglas de negocio**
- Al crear una venta: se valida stock, se descuenta, se registra un movimiento de **salida** en inventario y se genera la **factura** (`F-000001`) con IVA (19 % por defecto).
- Anular una venta devuelve el stock (movimiento de **entrada**).
- El stock solo cambia mediante movimientos de inventario (entrada / salida / ajuste) → queda trazabilidad.
- Eliminar producto = borrado lógico (`activo = false`) para no perder historial.

## Ejecutar con Docker (recomendado)

```bash
docker compose up --build
```

| Servicio | URL |
|----------|-----|
| Frontend | http://localhost:3000 |
| API + Swagger | http://localhost:8000/docs |
| MySQL | `localhost:3307` (usuario `inventario` / `inventario123`) |

Usuarios demo (se crean solos la primera vez):

| Rol | Email | Contraseña |
|-----|-------|-----------|
| Admin | admin@inventario.com | admin123 |
| Cliente | cliente@inventario.com | cliente123 |

Borrar todo (incluida la BD): `docker compose down -v`

## Ejecutar en modo desarrollo (sin Docker para back/front)

```bash
# 1) Solo la base de datos en Docker
docker compose up -d db

# 2) Backend
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows  (Linux/Mac: source .venv/bin/activate)
pip install -r requirements.txt
uvicorn app.main:app --reload   # http://localhost:8000/docs

# 3) Frontend (otra terminal)
cd frontend
npm install
npm run dev                     # http://localhost:5173
```

## Estructura

```
inventario-app/
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py          # App FastAPI, CORS, creación de tablas
│       ├── database.py      # Conexión MySQL (SQLAlchemy)
│       ├── models.py        # Entidades / tablas
│       ├── schemas.py       # Validación (Pydantic)
│       ├── auth.py          # JWT + bcrypt + roles
│       ├── seed.py          # Datos iniciales
│       └── routers/         # auth, productos, clientes, inventario, ventas, facturas, dashboard
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    └── src/
        ├── api.js           # Cliente HTTP con token
        ├── context/AuthContext.jsx
        ├── components/      # Layout (menú por rol), Modal
        └── pages/           # Login, Register, Catalogo, Ventas, Facturas, admin/*
```

## Endpoints principales

| Método | Ruta | Rol |
|--------|------|-----|
| POST | `/api/auth/login` · `/api/auth/register` | público |
| GET | `/api/productos` | todos |
| POST/PUT/DELETE | `/api/productos[/id]` | admin |
| CRUD | `/api/clientes` | admin |
| GET/POST | `/api/inventario` · GET `/api/inventario/alertas` | admin |
| GET/POST | `/api/ventas` | admin (todas) / cliente (propias) |
| POST | `/api/ventas/{id}/anular` | admin |
| GET | `/api/facturas[/id]` | admin / cliente (propias) |
| GET | `/api/dashboard` | admin |
