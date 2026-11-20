import os

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# Por defecto apunta al MySQL de docker-compose expuesto en el puerto 3307
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "mysql+pymysql://inventario:inventario123@localhost:3307/inventario_db",
)

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
