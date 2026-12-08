from sqlalchemy import CheckConstraint, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from database import Base


class Kategori(Base):
    __tablename__ = "kategori"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nama: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    deskripsi: Mapped[str | None] = mapped_column(Text, nullable=True)

    tanaman_list: Mapped[list["Tanaman"]] = relationship(back_populates="kategori_rel")


class Tanaman(Base):
    __tablename__ = "tanaman"
    __table_args__ = (
        CheckConstraint("frekuensi_siram >= 1", name="tanaman_frekuensi_siram_check"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    judul: Mapped[str] = mapped_column(String(100), nullable=False)
    nama_latin: Mapped[str] = mapped_column(String(100), nullable=False)
    frekuensi_siram: Mapped[int] = mapped_column(Integer, default=2, nullable=False)
    kebutuhan_cahaya: Mapped[str] = mapped_column(String(50), nullable=False)
    kategori_id: Mapped[int] = mapped_column(
        ForeignKey("kategori.id", ondelete="RESTRICT"), nullable=False
    )

    kategori_rel: Mapped["Kategori"] = relationship(back_populates="tanaman_list")