from datetime import datetime
from decimal import Decimal
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- Auth ----------
class LoginIn(BaseModel):
    email: str
    password: str


class RegisterIn(BaseModel):
    nombre: str = Field(min_length=2, max_length=100)
    documento: str = Field(min_length=3, max_length=20)
    email: str = Field(min_length=5, max_length=120)
    password: str = Field(min_length=6, max_length=72)
    telefono: Optional[str] = Field(default=None, max_length=20)
    direccion: Optional[str] = Field(default=None, max_length=200)


class UsuarioOut(ORM):
    id: int
    email: str
    rol: str
    cliente_id: Optional[int] = None


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioOut


# ---------- Producto ----------
class ProductoIn(BaseModel):
    codigo: str = Field(min_length=1, max_length=30)
    nombre: str = Field(min_length=1, max_length=100)
    descripcion: Optional[str] = None
    precio: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    stock_minimo: int = Field(default=5, ge=0)
    activo: bool = True


class ProductoCreate(ProductoIn):
    stock: int = Field(default=0, ge=0)


class ProductoOut(ORM):
    id: int
    codigo: str
    nombre: str
    descripcion: Optional[str]
    precio: float
    stock: int
    stock_minimo: int
    activo: bool


class ProductoMini(ORM):
    id: int
    codigo: str
    nombre: str


# ---------- Cliente ----------
class ClienteIn(BaseModel):
    nombre: str = Field(min_length=2, max_length=100)
    documento: str = Field(min_length=3, max_length=20)
    email: str = Field(min_length=5, max_length=120)
    telefono: Optional[str] = Field(default=None, max_length=20)
    direccion: Optional[str] = Field(default=None, max_length=200)


class ClienteOut(ORM):
    id: int
    nombre: str
    documento: str
    email: str
    telefono: Optional[str]
    direccion: Optional[str]
    creado_en: datetime


class ClienteMini(ORM):
    id: int
    nombre: str
    documento: str


# ---------- Inventario ----------
class MovimientoIn(BaseModel):
    producto_id: int
    tipo: Literal["entrada", "salida", "ajuste"]
    cantidad: int = Field(ge=0)
    motivo: Optional[str] = Field(default=None, max_length=200)


class MovimientoOut(ORM):
    id: int
    producto: ProductoMini
    tipo: str
    cantidad: int
    motivo: Optional[str]
    fecha: datetime


# ---------- Venta / Factura ----------
class ItemIn(BaseModel):
    producto_id: int
    cantidad: int = Field(gt=0)


class VentaIn(BaseModel):
    cliente_id: Optional[int] = None  # obligatorio solo si la registra un admin
    items: list[ItemIn] = Field(min_length=1)


class DetalleOut(ORM):
    id: int
    producto: ProductoMini
    cantidad: int
    precio_unitario: float
    subtotal: float


class FacturaMini(ORM):
    id: int
    numero: str


class VentaOut(ORM):
    id: int
    fecha: datetime
    total: float
    estado: str
    cliente: ClienteMini
    detalles: list[DetalleOut]
    factura: Optional[FacturaMini]


class FacturaOut(ORM):
    id: int
    numero: str
    fecha: datetime
    subtotal: float
    impuesto: float
    total: float
    venta: VentaOut
