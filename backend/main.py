from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from database import engine, get_db
from models import Kategori, Tanaman


@asynccontextmanager
async def lifespan(app: FastAPI):
    with Session(engine) as db:
        if not db.scalar(select(Kategori)):
            kategori_awal = {
                "Tanaman In-door": Kategori(nama="Tanaman In-door", deskripsi="Cocok untuk dalam ruangan"),
                "Tanaman Out-door": Kategori(nama="Tanaman Out-door", deskripsi="Cocok untuk luar ruangan"),
                "Tanaman In-door / Outdoor": Kategori(nama="Tanaman In-door / Outdoor", deskripsi="Fleksibel di dalam atau luar ruangan"),
                "Tanaman Out-door/In-door": Kategori(nama="Tanaman Out-door/In-door", deskripsi="Tahan panas dan bisa di dalam ruangan terang"),
                "Tanaman Out-door/ Semi In-door": Kategori(nama="Tanaman Out-door/ Semi In-door", deskripsi="Cocok di teras atau tempat teduh terang"),
                "Tanaman Gantung/In-door": Kategori(nama="Tanaman Gantung/In-door", deskripsi="Tanaman merambat atau gantung dalam ruangan"),
                "Tanaman Tempel/ Gantung": Kategori(nama="Tanaman Tempel/ Gantung", deskripsi="Tanaman epifit tempel atau gantung"),
            }
            db.add_all(kategori_awal.values())
            db.flush()

            data_awal = [
                ("Lidah Mertua", "Tanaman In-door / Outdoor", "Sansevieria trifasciata", 1, "Sedang hingga Penuh"),
                ("Janda Bolong", "Tanaman In-door", "Monstera adansonii", 2, "Sedang"),
                ("Monstera Deliciosa", "Tanaman In-door", "Monstera deliciosa", 2, "Sedang"),
                ("Sirih Gading", "Tanaman Gantung/In-door", "Epipremnum aureum", 2, "Sedang"),
                ("Lili Perdamaian", "Tanaman In-door", "Spathiphyllum wallisii", 3, "Teduh"),
                ("Aglaonema", "Tanaman In-door", "Aglaonema commuttaum", 2, "Teduh"),
                ("Kaktus Koboi", "Tanaman Out-door/In-door", "Cereus peruvianus", 2, "Penuh"),
                ("Keladi Hias", "Tanaman Out-door/ Semi In-door", "Caladium bicolor", 3, "Sedang"),
                ("Bunga Kertas", "Tanaman Out-door", "Bougainvillea spectabilis", 4, "Penuh"),
                ("Paku Tanduk Rusa", "Tanaman Tempel/ Gantung", "Platycerium bifurcatum", 2, "Teduh"),
            ]
            for judul, kat_nama, latin, siram, cahaya in data_awal:
                db.add(
                    Tanaman(
                        judul=judul,
                        nama_latin=latin,
                        frekuensi_siram=siram,
                        kebutuhan_cahaya=cahaya,
                        kategori_id=kategori_awal[kat_nama].id,
                    )
                )
            db.commit()
    yield


app = FastAPI(title="API Koleksi Tanaman Hias", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class KategoriOut(BaseModel):
    id: int
    nama: str
    deskripsi: str | None = None
    model_config = {"from_attributes": True}


class TanamanPayload(BaseModel):
    judul: str = Field(..., min_length=3, max_length=100)
    nama_latin: str = Field(..., min_length=2, max_length=100)
    frekuensi_siram: int = Field(..., ge=1)
    kebutuhan_cahaya: str = Field(..., max_length=50)
    kategori_id: int


class TanamanOut(BaseModel):
    id: int
    judul: str
    nama_latin: str
    frekuensi_siram: int
    kebutuhan_cahaya: str
    kategori_id: int
    kategori_nama: str


def to_out(t: Tanaman) -> TanamanOut:
    return TanamanOut(
        id=t.id,
        judul=t.judul,
        nama_latin=t.nama_latin,
        frekuensi_siram=t.frekuensi_siram,
        kebutuhan_cahaya=t.kebutuhan_cahaya,
        kategori_id=t.kategori_id,
        kategori_nama=t.kategori_rel.nama if t.kategori_rel else "",
    )


@app.get("/kategori", response_model=list[KategoriOut])
def get_kategori(db: Session = Depends(get_db)):
    return db.scalars(select(Kategori).order_by(Kategori.id)).all()


@app.get("/tanaman", response_model=list[TanamanOut])
def get_tanaman(db: Session = Depends(get_db)):
    stmt = select(Tanaman).options(joinedload(Tanaman.kategori_rel)).order_by(Tanaman.id)
    return [to_out(t) for t in db.scalars(stmt).all()]


@app.post("/tanaman", response_model=TanamanOut, status_code=status.HTTP_201_CREATED)
def create_tanaman(payload: TanamanPayload, db: Session = Depends(get_db)):
    if not db.get(Kategori, payload.kategori_id):
        raise HTTPException(status_code=404, detail="Kategori tidak ditemukan.")
    item = Tanaman(**payload.model_dump())
    db.add(item)
    db.commit()
    saved = db.scalar(
        select(Tanaman).options(joinedload(Tanaman.kategori_rel)).where(Tanaman.id == item.id)
    )
    return to_out(saved)


@app.put("/tanaman/{item_id}", response_model=TanamanOut)
def update_tanaman(item_id: int, payload: TanamanPayload, db: Session = Depends(get_db)):
    item = db.get(Tanaman, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Tanaman tidak ditemukan.")
    if not db.get(Kategori, payload.kategori_id):
        raise HTTPException(status_code=404, detail="Kategori tidak ditemukan.")
    for k, v in payload.model_dump().items():
        setattr(item, k, v)
    db.commit()
    saved = db.scalar(
        select(Tanaman).options(joinedload(Tanaman.kategori_rel)).where(Tanaman.id == item_id)
    )
    return to_out(saved)


@app.delete("/tanaman/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_tanaman(item_id: int, db: Session = Depends(get_db)):
    item = db.get(Tanaman, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Tanaman tidak ditemukan.")
    db.delete(item)
    db.commit()
