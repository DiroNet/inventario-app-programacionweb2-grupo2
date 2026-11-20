from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import require_admin
from ..database import get_db
from ..models import MovimientoInventario, Producto, Usuario
from ..schemas import MovimientoIn, MovimientoOut, ProductoOut

router = APIRouter(prefix="/inventario", tags=["inventario"])


@router.get("", response_model=list[MovimientoOut])
def movimientos(
    producto_id: Optional[int] = None,
    limite: int = 200,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_admin),
):
    q = select(MovimientoInventario).order_by(MovimientoInventario.id.desc()).limit(limite)
    if producto_id:
        q = q.where(MovimientoInventario.producto_id == producto_id)
    return db.scalars(q).all()


@router.get("/alertas", response_model=list[ProductoOut])
def bajo_stock(db: Session = Depends(get_db), _: Usuario = Depends(require_admin)):
    q = select(Producto).where(Producto.activo.is_(True), Producto.stock <= Producto.stock_minimo).order_by(Producto.stock)
    return db.scalars(q).all()


@router.post("", response_model=MovimientoOut, status_code=201)
def registrar(data: MovimientoIn, db: Session = Depends(get_db), _: Usuario = Depends(require_admin)):
    """entrada: suma stock · salida: resta stock · ajuste: fija el stock al valor indicado."""
    producto = db.scalar(select(Producto).where(Producto.id == data.producto_id).with_for_update())
    if not producto:
        raise HTTPException(404, "Producto no encontrado")

    if data.tipo in ("entrada", "salida") and data.cantidad == 0:
        raise HTTPException(400, "La cantidad debe ser mayor a 0")

    if data.tipo == "entrada":
        producto.stock += data.cantidad
    elif data.tipo == "salida":
        if data.cantidad > producto.stock:
            raise HTTPException(400, f"Stock insuficiente (disponible: {producto.stock})")
        producto.stock -= data.cantidad
    else:
        producto.stock = data.cantidad

    mov = MovimientoInventario(**data.model_dump())
    db.add(mov)
    db.commit()
    db.refresh(mov)
    return mov
