import os
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import OperationalError

from . import models  # noqa: F401  (registra las tablas en Base.metadata)
from .database import Base, SessionLocal, engine
from .routers import auth, clientes, dashboard, facturas, inventario, productos, ventas
from .routers.ventas import IVA
from .seed import seed


def init_db(intentos: int = 30) -> None:
    for i in range(intentos):
        try:
            Base.metadata.create_all(bind=engine)
            break
        except OperationalError:
            print(f"Esperando a MySQL... ({i + 1}/{intentos})")
            time.sleep(2)
    else:
        raise RuntimeError("No se pudo conectar a MySQL")
    with SessionLocal() as db:
        seed(db)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title="API Inventario", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (auth, productos, clientes, inventario, ventas, facturas, dashboard):
    app.include_router(r.router, prefix="/api")


@app.get("/api/health", tags=["general"])
def health():
    return {"status": "ok"}


@app.get("/api/config", tags=["general"])
def config():
    return {"iva": float(IVA)}
