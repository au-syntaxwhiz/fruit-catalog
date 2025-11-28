from sqlalchemy import Boolean, Column, Integer, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.types import JSON

from .database import Base


class Fruit(Base):
    __tablename__ = "fruits"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    name_lower = Column(String(100), index=True, nullable=False)
    colors = Column(JSON().with_variant(JSONB, "postgresql"), nullable=False, default=list)
    in_season = Column(Boolean, nullable=False, default=False, index=True)
