from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Factura, Usuario, Venta
from ..schemas import FacturaOut

router = APIRouter(prefix="/facturas", tags=["facturas"])


@router.get("", response_model=list[FacturaOut])
def listar(db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    q = select(Factura).order_by(Factura.id.desc())
    if usuario.rol != "admin":
        q = q.join(Venta).where(Venta.cliente_id == usuario.cliente_id)
    return db.scalars(q).all()


@router.get("/{factura_id}", response_model=FacturaOut)
def obtener(factura_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    factura = db.get(Factura, factura_id)
    if not factura or (usuario.rol != "admin" and factura.venta.cliente_id != usuario.cliente_id):
        raise HTTPException(404, "Factura no encontrada")
    return factura
