from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..auth import get_current_user, require_admin
from ..database import get_db
from ..models import MovimientoInventario, Producto, Usuario
from ..schemas import ProductoCreate, ProductoIn, ProductoOut

router = APIRouter(prefix="/productos", tags=["productos"])


def _get(db: Session, producto_id: int) -> Producto:
    producto = db.get(Producto, producto_id)
    if not producto:
        raise HTTPException(404, "Producto no encontrado")
    return producto


def _commit(db: Session):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(400, "Ya existe un producto con ese código")


@router.get("", response_model=list[ProductoOut])
def listar(solo_activos: bool = False, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    q = select(Producto).order_by(Producto.nombre)
    if solo_activos or usuario.rol != "admin":
        q = q.where(Producto.activo.is_(True))
    return db.scalars(q).all()


@router.get("/{producto_id}", response_model=ProductoOut)
def obtener(producto_id: int, db: Session = Depends(get_db), _: Usuario = Depends(get_current_user)):
    return _get(db, producto_id)


@router.post("", response_model=ProductoOut, status_code=201)
def crear(data: ProductoCreate, db: Session = Depends(get_db), _: Usuario = Depends(require_admin)):
    producto = Producto(**data.model_dump())
    if data.stock > 0:
        producto.movimientos.append(MovimientoInventario(tipo="entrada", cantidad=data.stock, motivo="Stock inicial"))
    db.add(producto)
    _commit(db)
    db.refresh(producto)
    return producto


@router.put("/{producto_id}", response_model=ProductoOut)
def actualizar(producto_id: int, data: ProductoIn, db: Session = Depends(get_db), _: Usuario = Depends(require_admin)):
    """El stock NO se edita aquí: se modifica con movimientos de inventario."""
    producto = _get(db, producto_id)
    for campo, valor in data.model_dump().items():
        setattr(producto, campo, valor)
    _commit(db)
    db.refresh(producto)
    return producto


@router.delete("/{producto_id}", status_code=204)
def desactivar(producto_id: int, db: Session = Depends(get_db), _: Usuario = Depends(require_admin)):
    """Borrado lógico: se conserva el historial de ventas e inventario."""
    producto = _get(db, producto_id)
    producto.activo = False
    db.commit()
