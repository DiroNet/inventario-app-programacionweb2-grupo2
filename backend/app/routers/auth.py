from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import create_token, get_current_user, hash_password, verify_password
from ..database import get_db
from ..models import Cliente, Usuario
from ..schemas import LoginIn, RegisterIn, TokenOut, UsuarioOut

router = APIRouter(prefix="/auth", tags=["auth"])


def _token(usuario: Usuario) -> TokenOut:
    return TokenOut(access_token=create_token(usuario), usuario=UsuarioOut.model_validate(usuario))


@router.post("/login", response_model=TokenOut)
def login(data: LoginIn, db: Session = Depends(get_db)):
    usuario = db.scalar(select(Usuario).where(Usuario.email == data.email.strip().lower()))
    if not usuario or not verify_password(data.password, usuario.password_hash):
        raise HTTPException(401, "Email o contraseña incorrectos")
    return _token(usuario)


@router.post("/register", response_model=TokenOut, status_code=201)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    """Registro público: crea un usuario con rol cliente y su ficha de Cliente."""
    email = data.email.strip().lower()
    if db.scalar(select(Usuario).where(Usuario.email == email)):
        raise HTTPException(400, "El email ya está registrado")

    # Si el admin ya había creado el cliente con ese documento, se vincula
    cliente = db.scalar(select(Cliente).where(Cliente.documento == data.documento))
    if cliente and cliente.usuario_id:
        raise HTTPException(400, "Ya existe una cuenta con ese documento")
    if not cliente:
        cliente = Cliente(documento=data.documento)
    cliente.nombre = data.nombre
    cliente.email = email
    cliente.telefono = data.telefono
    cliente.direccion = data.direccion

    usuario = Usuario(email=email, password_hash=hash_password(data.password), rol="cliente")
    usuario.cliente = cliente
    db.add(usuario)
    db.commit()
    db.refresh(usuario)
    return _token(usuario)


@router.get("/me", response_model=UsuarioOut)
def me(usuario: Usuario = Depends(get_current_user)):
    return usuario
