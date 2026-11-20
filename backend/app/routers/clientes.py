from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..auth import require_admin
from ..database import get_db
from ..models import Cliente, Usuario
from ..schemas import ClienteIn, ClienteOut

router = APIRouter(prefix="/clientes", tags=["clientes"])


def _get(db: Session, cliente_id: int) -> Cliente:
    cliente = db.get(Cliente, cliente_id)
    if not cliente:
        raise HTTPException(404, "Cliente no encontrado")
    return cliente


def _commit(db: Session):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(400, "Ya existe un cliente con ese documento")


@router.get("", response_model=list[ClienteOut])
def listar(db: Session = Depends(get_db), _: Usuario = Depends(require_admin)):
    return db.scalars(select(Cliente).order_by(Cliente.nombre)).all()


@router.get("/{cliente_id}", response_model=ClienteOut)
def obtener(cliente_id: int, db: Session = Depends(get_db), _: Usuario = Depends(require_admin)):
    return _get(db, cliente_id)


@router.post("", response_model=ClienteOut, status_code=201)
def crear(data: ClienteIn, db: Session = Depends(get_db), _: Usuario = Depends(require_admin)):
    cliente = Cliente(**data.model_dump())
    db.add(cliente)
    _commit(db)
    db.refresh(cliente)
    return cliente


@router.put("/{cliente_id}", response_model=ClienteOut)
def actualizar(cliente_id: int, data: ClienteIn, db: Session = Depends(get_db), _: Usuario = Depends(require_admin)):
    cliente = _get(db, cliente_id)
    for campo, valor in data.model_dump().items():
        setattr(cliente, campo, valor)
    _commit(db)
    db.refresh(cliente)
    return cliente


@router.delete("/{cliente_id}", status_code=204)
def eliminar(cliente_id: int, db: Session = Depends(get_db), _: Usuario = Depends(require_admin)):
    cliente = _get(db, cliente_id)
    if cliente.ventas:
        raise HTTPException(400, "No se puede eliminar: el cliente tiene ventas registradas")
    if cliente.usuario_id:
        raise HTTPException(400, "No se puede eliminar: el cliente tiene una cuenta de usuario")
    db.delete(cliente)
    db.commit()
