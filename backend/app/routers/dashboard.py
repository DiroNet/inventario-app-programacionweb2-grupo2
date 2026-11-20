from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..auth import require_admin
from ..database import get_db
from ..models import Cliente, Producto, Usuario, Venta
from ..schemas import ProductoOut, VentaOut

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("")
def resumen(db: Session = Depends(get_db), _: Usuario = Depends(require_admin)):
    pagadas = Venta.estado == "pagada"
    bajo_stock = db.scalars(
        select(Producto).where(Producto.activo.is_(True), Producto.stock <= Producto.stock_minimo).order_by(Producto.stock)
    ).all()
    ultimas = db.scalars(select(Venta).order_by(Venta.id.desc()).limit(5)).all()
    return {
        "productos": db.scalar(select(func.count()).select_from(Producto).where(Producto.activo.is_(True))),
        "clientes": db.scalar(select(func.count()).select_from(Cliente)),
        "ventas": db.scalar(select(func.count()).select_from(Venta).where(pagadas)),
        "ingresos": float(db.scalar(select(func.coalesce(func.sum(Venta.total), 0)).where(pagadas))),
        "bajo_stock": [ProductoOut.model_validate(p) for p in bajo_stock],
        "ultimas_ventas": [VentaOut.model_validate(v) for v in ultimas],
    }
