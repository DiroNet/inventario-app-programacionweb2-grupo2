"""Datos iniciales: usuarios demo y productos de ejemplo (solo si la BD está vacía)."""
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .auth import hash_password
from .models import Cliente, MovimientoInventario, Producto, Usuario

PRODUCTOS = [
    ("P001", "Teclado mecánico", "Switches rojos, retroiluminado", "45.90", 25),
    ("P002", "Mouse inalámbrico", "2.4 GHz, 1600 DPI", "18.50", 40),
    ("P003", "Monitor 24\"", "Full HD IPS 75Hz", "129.99", 10),
    ("P004", "Audífonos USB", "Con micrófono y cancelación de ruido", "32.00", 15),
    ("P005", "Memoria USB 64GB", "USB 3.1", "9.99", 60),
    ("P006", "Disco SSD 1TB", "NVMe M.2", "74.90", 4),
]


def seed(db: Session) -> None:
    if db.scalar(select(func.count()).select_from(Usuario)):
        return

    admin = Usuario(email="admin@inventario.com", password_hash=hash_password("admin123"), rol="admin")
    demo = Usuario(email="cliente@inventario.com", password_hash=hash_password("cliente123"), rol="cliente")
    demo.cliente = Cliente(
        nombre="Cliente Demo",
        documento="1000000001",
        email=demo.email,
        telefono="3000000000",
        direccion="Calle 1 # 2-3",
    )
    db.add_all([admin, demo])

    for codigo, nombre, desc, precio, stock in PRODUCTOS:
        p = Producto(codigo=codigo, nombre=nombre, descripcion=desc, precio=Decimal(precio), stock=stock, stock_minimo=5)
        p.movimientos.append(MovimientoInventario(tipo="entrada", cantidad=stock, motivo="Inventario inicial"))
        db.add(p)

    db.commit()
    print("Datos iniciales cargados")
