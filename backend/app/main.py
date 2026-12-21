import json
import smtplib
import time
import uuid
from contextlib import asynccontextmanager
from email.message import EmailMessage

from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from .config import (
    ALLOWED_ORIGINS,
    DATABASE_URL,
    DATABASE_URL_UNPOOLED,
    NOTIFY_EMAIL,
    SMTP_HOST,
    SMTP_PASS,
    SMTP_PORT,
    SMTP_USER,
    UPLOAD_DIR,
)
from .database import Base, SessionLocal, engine, get_db
from sqlalchemy import create_engine, text
from .models import (
    AdminUser,
    BoardImageSlotModel,
    EnquiryModel,
    PortfolioBoardModel,
    SiteProfileModel,
    UploadedMediaModel,
)
from .schemas import (
    AdminMeResponse,
    BoardSlotOut,
    BoardSlotUpdate,
    EnquiryCreate,
    EnquiryOut,
    LoginRequest,
    PortfolioBoardCreate,
    PortfolioBoardOut,
    PortfolioBoardUpdate,
    SiteProfileOut,
    SiteProfileUpdate,
    TokenResponse,
)
from .security import (
    bearer_scheme,
    create_access_token,
    get_current_admin,
    revoke_access_token,
    verify_password,
)
from fastapi.security import HTTPAuthorizationCredentials
from .seed import seed_database
from .storage import delete_local_upload, save_uploaded_image


# Simple in-memory rate limit for contact & login endpoints
_rate_buckets: dict[str, list[float]] = {}


def check_rate_limit(key: str, max_hits: int, window_seconds: int) -> None:
    now = time.time()
    hits = [ts for ts in _rate_buckets.get(key, []) if now - ts < window_seconds]
    if len(hits) >= max_hits:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Please wait a moment and try again.",
        )
    hits.append(now)
    _rate_buckets[key] = hits


def _normalize_media_url(url: str | None, request: Request | None = None) -> str | None:
    if not url or "/api/media/" not in url:
        return url
    media_path = "/api/media/" + url.split("/api/media/", 1)[1]
    if url.startswith("http://localhost:") or url.startswith("http://127.0.0.1:") or url.startswith("/api/media/"):
        if request is not None:
            proto = request.headers.get("x-forwarded-proto", request.url.scheme)
            host = request.headers.get("x-forwarded-host", request.url.netloc)
            return f"{proto}://{host}{media_path}"
    return url


def _request_origin(request: Request) -> str:
    proto = request.headers.get("x-forwarded-proto", request.url.scheme)
    host = request.headers.get("x-forwarded-host", request.url.netloc)
    return f"{proto}://{host}".rstrip("/")


def serialize_profile(p: SiteProfileModel, request: Request | None = None) -> SiteProfileOut:
    return SiteProfileOut(
        name=p.name,
        brandTag=p.brand_tag,
        roles=p.roles,
        year=p.year,
        email=p.email,
        whatsapp=p.whatsapp,
        instagram=p.instagram,
        behance=p.behance,
        linkedin=p.linkedin or "",
        portraitUrl=_normalize_media_url(p.portrait_url, request),
        heroImageUrl=_normalize_media_url(p.hero_image_url, request),
    )


def serialize_slot(s: BoardImageSlotModel, request: Request | None = None) -> BoardSlotOut:
    return BoardSlotOut(
        id=s.id,
        url=_normalize_media_url(s.url, request),
        alt=s.alt,
        caption=s.caption,
        label=s.label,
        theme=s.theme,
    )


def serialize_board(b: PortfolioBoardModel) -> PortfolioBoardOut:
    try:
        palette = json.loads(b.palette_json or "[]")
    except Exception:
        palette = []
    return PortfolioBoardOut(
        id=b.id,
        title=b.title,
        category=b.category,
        metaLabel=b.meta_label,
        metaValue=b.meta_value,
        layout=b.layout,
        frameColor=b.frame_color,
        palette=palette,
        slots=[serialize_slot(s) for s in b.slots],
    )


def send_enquiry_email(enquiry: EnquiryModel) -> None:
    if not (SMTP_HOST and SMTP_USER and SMTP_PASS and NOTIFY_EMAIL):
        return
    try:
        msg = EmailMessage()
        msg["Subject"] = f"New Portfolio Enquiry from {enquiry.name}"
        msg["From"] = SMTP_USER
        msg["To"] = NOTIFY_EMAIL
        msg.set_content(
            f"Name: {enquiry.name}\n"
            f"Email: {enquiry.email}\n"
            f"Project Type: {enquiry.project_type}\n"
            f"Budget: {enquiry.budget_range}\n\n"
            f"Message:\n{enquiry.message}"
        )
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as smtp:
            smtp.starttls()
            smtp.login(SMTP_USER, SMTP_PASS)
            smtp.send_message(msg)
    except Exception:
        pass


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Use direct/unpooled connection for DDL when configured (Neon best practice)
    if DATABASE_URL_UNPOOLED != DATABASE_URL:
        ddl_engine = create_engine(DATABASE_URL_UNPOOLED, pool_pre_ping=True, future=True)
        try:
            Base.metadata.create_all(bind=ddl_engine)
        finally:
            ddl_engine.dispose()
    else:
        Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Mayur Sawant Portfolio API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


# ---------------------------------------------------------------------------
# Health & Public Read Endpoints
# ---------------------------------------------------------------------------
@app.get("/")
def root():
    return {
        "status": "ok",
        "service": "Mayur Sawant Portfolio API",
        "health": "/api/health",
        "docs": "/docs",
    }


@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "postgresql"}


@app.get("/api/media/{media_id}")
def serve_media(media_id: str, db: Session = Depends(get_db)):
    media = db.get(UploadedMediaModel, media_id)
    if media is None:
        raise HTTPException(status_code=404, detail="Media not found.")
    return Response(
        content=media.data,
        media_type=media.content_type,
        headers={
            "Cache-Control": "public, max-age=31536000, immutable",
        },
    )


@app.get("/api/profile", response_model=SiteProfileOut)
def get_profile(db: Session = Depends(get_db)):
    profile = db.get(SiteProfileModel, "default")
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found.")
    return serialize_profile(profile)


@app.get("/api/boards", response_model=list[PortfolioBoardOut])
def list_boards(db: Session = Depends(get_db)):
    boards = (
        db.query(PortfolioBoardModel)
        .order_by(PortfolioBoardModel.sort_order.asc(), PortfolioBoardModel.created_at.asc())
        .all()
    )
    return [serialize_board(b) for b in boards]


@app.get("/api/boards/{board_id}", response_model=PortfolioBoardOut)
def get_board(board_id: str, db: Session = Depends(get_db)):
    board = db.get(PortfolioBoardModel, board_id)
    if not board:
        raise HTTPException(status_code=404, detail="Board not found.")
    return serialize_board(board)


@app.post("/api/enquiries", status_code=status.HTTP_201_CREATED)
def submit_enquiry(
    payload: EnquiryCreate,
    request: Request,
    db: Session = Depends(get_db),
):
    client_ip = request.client.host if request.client else "unknown"
    check_rate_limit(f"enquiry:{client_ip}", max_hits=5, window_seconds=300)

    # Silent honeypot rejection for bots
    if payload.website.strip():
        return {"status": "received"}

    enquiry = EnquiryModel(
        id=f"enq-{uuid.uuid4().hex[:12]}",
        name=payload.name.strip(),
        email=payload.email.strip(),
        project_type=payload.projectType.strip(),
        budget_range=payload.budgetRange.strip(),
        message=payload.message.strip(),
    )
    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)
    send_enquiry_email(enquiry)
    return {"status": "received", "id": enquiry.id}


# ---------------------------------------------------------------------------
# JWT Authentication Endpoints
# ---------------------------------------------------------------------------
@app.post("/api/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    client_ip = request.client.host if request.client else "unknown"
    check_rate_limit(f"login:{client_ip}", max_hits=10, window_seconds=300)

    admin = (
        db.query(AdminUser)
        .filter(AdminUser.username == payload.username.strip())
        .first()
    )
    if not admin or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
        )

    token, expires_in = create_access_token(db, admin.id, admin.username)
    return TokenResponse(
        access_token=token,
        expires_in=expires_in,
        username=admin.username,
    )


@app.post("/api/auth/logout")
def logout(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
):
    if credentials and credentials.scheme.lower() == "bearer":
        revoke_access_token(credentials.credentials, db)
    return {"status": "signed_out"}


@app.get("/api/auth/me", response_model=AdminMeResponse)
def auth_me(admin: AdminUser = Depends(get_current_admin)):
    return AdminMeResponse(id=admin.id, username=admin.username)


# ---------------------------------------------------------------------------
# JWT-Protected Admin Endpoints
# ---------------------------------------------------------------------------
@app.put("/api/admin/profile", response_model=SiteProfileOut)
def update_profile(
    payload: SiteProfileUpdate,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    profile = db.get(SiteProfileModel, "default")
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found.")

    mapping = {
        "name": "name",
        "brandTag": "brand_tag",
        "roles": "roles",
        "year": "year",
        "email": "email",
        "whatsapp": "whatsapp",
        "instagram": "instagram",
        "behance": "behance",
        "linkedin": "linkedin",
    }
    for api_field, db_field in mapping.items():
        value = getattr(payload, api_field)
        if value is not None:
            setattr(profile, db_field, value)

    db.commit()
    db.refresh(profile)
    return serialize_profile(profile)


@app.post("/api/admin/profile/portrait", response_model=SiteProfileOut)
async def upload_portrait(
    request: Request,
    file: UploadFile = File(...),
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    profile = db.get(SiteProfileModel, "default")
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found.")

    new_url = await save_uploaded_image(file, db, subfolder="profile", request_base_url=_request_origin(request))
    delete_local_upload(profile.portrait_url, db)
    profile.portrait_url = new_url
    db.commit()
    db.refresh(profile)
    return serialize_profile(profile, request)


@app.post("/api/admin/profile/hero", response_model=SiteProfileOut)
async def upload_hero_image(
    request: Request,
    file: UploadFile = File(...),
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    profile = db.get(SiteProfileModel, "default")
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found.")

    new_url = await save_uploaded_image(file, db, subfolder="profile", request_base_url=_request_origin(request))
    delete_local_upload(profile.hero_image_url, db)
    profile.hero_image_url = new_url
    db.commit()
    db.refresh(profile)
    return serialize_profile(profile, request)


@app.post("/api/admin/boards", response_model=PortfolioBoardOut, status_code=201)
def create_board(
    payload: PortfolioBoardCreate,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    count = db.query(PortfolioBoardModel).count()
    board_id = f"board-{uuid.uuid4().hex[:10]}"
    board = PortfolioBoardModel(
        id=board_id,
        title=payload.title.strip(),
        category=payload.category.strip(),
        meta_label=payload.metaLabel.strip(),
        meta_value=payload.metaValue.strip(),
        layout=payload.layout if payload.layout in {"brand-identity", "brand-flyer", "grid-3x3"} else "grid-3x3",
        frame_color=payload.frameColor if payload.frameColor in {"white", "black"} else "white",
        palette_json=json.dumps(payload.palette),
        sort_order=count,
    )
    db.add(board)
    slot_count = 8 if board.layout == "brand-identity" else 10 if board.layout == "brand-flyer" else 9
    for idx in range(slot_count):
        db.add(
            BoardImageSlotModel(
                id=f"{board_id}-slot-{idx + 1}",
                board_id=board_id,
                slot_index=idx,
                url=None,
                alt=f"Slot {idx + 1}",
                caption=f"Image {idx + 1}",
                label=f"0{idx + 1}",
                theme="dark",
            )
        )
    db.commit()
    db.refresh(board)
    return serialize_board(board)


@app.put("/api/admin/boards/{board_id}", response_model=PortfolioBoardOut)
def update_board(
    board_id: str,
    payload: PortfolioBoardUpdate,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    board = db.get(PortfolioBoardModel, board_id)
    if not board:
        raise HTTPException(status_code=404, detail="Board not found.")

    if payload.title is not None:
        board.title = payload.title
    if payload.category is not None:
        board.category = payload.category
    if payload.metaLabel is not None:
        board.meta_label = payload.metaLabel
    if payload.metaValue is not None:
        board.meta_value = payload.metaValue
    if payload.frameColor in {"white", "black"}:
        board.frame_color = payload.frameColor
    if payload.palette is not None:
        board.palette_json = json.dumps(payload.palette)

    db.commit()
    db.refresh(board)
    return serialize_board(board)


@app.delete("/api/admin/boards/{board_id}")
def delete_board(
    board_id: str,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    board = db.get(PortfolioBoardModel, board_id)
    if not board:
        raise HTTPException(status_code=404, detail="Board not found.")
    for slot in board.slots:
        delete_local_upload(slot.url, db)
    db.delete(board)
    db.commit()
    return {"status": "deleted", "id": board_id}


@app.put("/api/admin/boards/{board_id}/slots/{slot_id}", response_model=BoardSlotOut)
def update_slot_meta(
    board_id: str,
    slot_id: str,
    payload: BoardSlotUpdate,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    slot = (
        db.query(BoardImageSlotModel)
        .filter(BoardImageSlotModel.id == slot_id, BoardImageSlotModel.board_id == board_id)
        .first()
    )
    if not slot:
        raise HTTPException(status_code=404, detail="Image slot not found.")

    if payload.alt is not None:
        slot.alt = payload.alt
    if payload.caption is not None:
        slot.caption = payload.caption
    if payload.label is not None:
        slot.label = payload.label
    if payload.theme in {"dark", "light"}:
        slot.theme = payload.theme

    db.commit()
    db.refresh(slot)
    return serialize_slot(slot)


@app.post("/api/admin/boards/{board_id}/slots/{slot_id}/image", response_model=BoardSlotOut)
async def upload_slot_image(
    board_id: str,
    slot_id: str,
    request: Request,
    file: UploadFile = File(...),
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Upload or replace ONE individual image slot separately."""
    slot = (
        db.query(BoardImageSlotModel)
        .filter(BoardImageSlotModel.id == slot_id, BoardImageSlotModel.board_id == board_id)
        .first()
    )
    if not slot:
        raise HTTPException(status_code=404, detail="Image slot not found.")

    new_url = await save_uploaded_image(file, db, subfolder="slots", request_base_url=_request_origin(request))
    delete_local_upload(slot.url, db)
    slot.url = new_url
    if not slot.alt:
        slot.alt = slot.caption or (file.filename or "Artwork")
    db.commit()
    db.refresh(slot)
    return serialize_slot(slot, request)


@app.delete("/api/admin/boards/{board_id}/slots/{slot_id}/image", response_model=BoardSlotOut)
def delete_slot_image(
    board_id: str,
    slot_id: str,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    slot = (
        db.query(BoardImageSlotModel)
        .filter(BoardImageSlotModel.id == slot_id, BoardImageSlotModel.board_id == board_id)
        .first()
    )
    if not slot:
        raise HTTPException(status_code=404, detail="Image slot not found.")

    delete_local_upload(slot.url, db)
    slot.url = None
    db.commit()
    db.refresh(slot)
    return serialize_slot(slot)


@app.get("/api/admin/enquiries", response_model=list[EnquiryOut])
def list_enquiries(
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    rows = db.query(EnquiryModel).order_by(EnquiryModel.created_at.desc()).all()
    return [
        EnquiryOut(
            id=r.id,
            name=r.name,
            email=r.email,
            projectType=r.project_type,
            budgetRange=r.budget_range,
            message=r.message,
            createdAt=r.created_at.isoformat(),
        )
        for r in rows
    ]
