import os
from collections import defaultdict
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import get_current_user, require_admin
from ..database import get_db
from ..models import Cliente, DetalleVenta, Factura, MovimientoInventario, Producto, Usuario, Venta
from ..schemas import VentaIn, VentaOut

router = APIRouter(prefix="/ventas", tags=["ventas"])

IVA = Decimal(os.getenv("IVA", "0.19"))
CENTAVOS = Decimal("0.01")


def _get_visible(db: Session, venta_id: int, usuario: Usuario) -> Venta:
    venta = db.get(Venta, venta_id)
    if not venta or (usuario.rol != "admin" and venta.cliente_id != usuario.cliente_id):
        raise HTTPException(404, "Venta no encontrada")
    return venta


@router.get("", response_model=list[VentaOut])
def listar(db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    q = select(Venta).order_by(Venta.id.desc())
    if usuario.rol != "admin":
        q = q.where(Venta.cliente_id == usuario.cliente_id)
    return db.scalars(q).all()


@router.get("/{venta_id}", response_model=VentaOut)
def obtener(venta_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    return _get_visible(db, venta_id, usuario)


@router.post("", response_model=VentaOut, status_code=201)
def crear(data: VentaIn, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    """Registra la venta, descuenta stock, guarda movimientos de inventario y genera la factura."""
    if usuario.rol == "admin":
        if not data.cliente_id or not db.get(Cliente, data.cliente_id):
            raise HTTPException(400, "Debe seleccionar un cliente válido")
        cliente_id = data.cliente_id
    else:
        if not usuario.cliente_id:
            raise HTTPException(400, "Tu usuario no tiene ficha de cliente")
        cliente_id = usuario.cliente_id

    # Agrupa cantidades si el mismo producto viene repetido
    cantidades: dict[int, int] = defaultdict(int)
    for item in data.items:
        cantidades[item.producto_id] += item.cantidad

    # Bloquea las filas para evitar vender el mismo stock dos veces
    productos = {
        p.id: p
        for p in db.scalars(select(Producto).where(Producto.id.in_(cantidades)).with_for_update())
    }

    venta = Venta(cliente_id=cliente_id, total=0)
    subtotal = Decimal("0")
    for producto_id, cantidad in cantidades.items():
        p = productos.get(producto_id)
        if not p or not p.activo:
            raise HTTPException(404, f"Producto {producto_id} no disponible")
        if p.stock < cantidad:
            raise HTTPException(400, f"Stock insuficiente para '{p.nombre}' (disponible: {p.stock})")
        p.stock -= cantidad
        linea = p.precio * cantidad
        subtotal += linea
        venta.detalles.append(
            DetalleVenta(producto=p, cantidad=cantidad, precio_unitario=p.precio, subtotal=linea)
        )

    impuesto = (subtotal * IVA).quantize(CENTAVOS)
    venta.total = subtotal + impuesto
    db.add(venta)
    db.flush()  # obtiene venta.id

    for det in venta.detalles:
        db.add(MovimientoInventario(producto_id=det.producto_id, tipo="salida",
                                    cantidad=det.cantidad, motivo=f"Venta #{venta.id}"))
    venta.factura = Factura(numero=f"F-{venta.id:06d}", subtotal=subtotal, impuesto=impuesto, total=venta.total)

    db.commit()
    db.refresh(venta)
    return venta


@router.post("/{venta_id}/anular", response_model=VentaOut)
def anular(venta_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(require_admin)):
    """Anula la venta y devuelve el stock al inventario."""
    venta = _get_visible(db, venta_id, usuario)
    if venta.estado == "anulada":
        raise HTTPException(400, "La venta ya está anulada")
    for det in venta.detalles:
        det.producto.stock += det.cantidad
        db.add(MovimientoInventario(producto_id=det.producto_id, tipo="entrada",
                                    cantidad=det.cantidad, motivo=f"Anulación venta #{venta.id}"))
    venta.estado = "anulada"
    db.commit()
    db.refresh(venta)
    return venta
