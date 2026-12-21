import json
from sqlalchemy.orm import Session
from .config import ADMIN_PASSWORD, ADMIN_USERNAME
from .models import AdminUser, BoardImageSlotModel, PortfolioBoardModel, SiteProfileModel
from .security import hash_password


def _make_slots(board_id: str, prefix: str, labels: list[str], theme: str = "dark"):
    return [
        BoardImageSlotModel(
            id=f"{prefix}-{idx + 1}",
            board_id=board_id,
            slot_index=idx,
            url=None,
            alt=f"{label} artwork slot {idx + 1}",
            caption=label,
            label=label,
            theme=theme,
        )
        for idx, label in enumerate(labels)
    ]


def seed_database(db: Session) -> None:
    # 1. Seed initial Admin user (idempotent)
    existing_admin = (
        db.query(AdminUser).filter(AdminUser.username == ADMIN_USERNAME).first()
    )
    if existing_admin is None:
        db.add(
            AdminUser(
                id="admin-primary",
                username=ADMIN_USERNAME,
                password_hash=hash_password(ADMIN_PASSWORD),
            )
        )

    # 2. Seed Site Profile
    if db.get(SiteProfileModel, "default") is None:
        db.add(
            SiteProfileModel(
                id="default",
                name="Mayur Sawant",
                brand_tag="MAYUR SAWANT",
                roles="Graphic Designer | UI/UX | Brand Identity",
                year="2026",
                email="hello@mayursawant.design",
                whatsapp="+91 98765 43210",
                instagram="@mayursawant.design",
                behance="behance.net/mayursawant",
                linkedin="linkedin.com/in/mayursawant",
                portrait_url=None,
                hero_image_url="/images/hero-folder-hand.png",
            )
        )

    # 3. Seed default portfolio boards if table is empty
    if db.query(PortfolioBoardModel).count() == 0:
        boards = [
            (
                PortfolioBoardModel(
                    id="board-brand-identity",
                    title="Brand Identity",
                    category="Brand Identity",
                    meta_label="INDUSTRY",
                    meta_value="Coffee & Botanicals",
                    layout="brand-identity",
                    frame_color="white",
                    palette_json=json.dumps(["#2E5339", "#A86C3A", "#070708"]),
                    sort_order=0,
                ),
                [
                    BoardImageSlotModel(
                        id="bi-1",
                        board_id="board-brand-identity",
                        slot_index=0,
                        url="/images/kora-roasters.jpg",
                        alt="Kora Coffee Roasters packaging mockup",
                        caption="Packaging & Signage System",
                        label="01",
                        theme="dark",
                    ),
                    BoardImageSlotModel(
                        id="bi-2",
                        board_id="board-brand-identity",
                        slot_index=1,
                        url="/images/velo-audio.jpg",
                        alt="Velo spatial audio mobile UI presentation",
                        caption="Digital Touchpoint UI",
                        label="02",
                        theme="dark",
                    ),
                    BoardImageSlotModel(
                        id="bi-3",
                        board_id="board-brand-identity",
                        slot_index=2,
                        url="/images/tala-skincare.jpg",
                        alt="Tala botanical skincare amber bottle and box mockup",
                        caption="Box & Bottle Direction",
                        label="03",
                        theme="dark",
                    ),
                    BoardImageSlotModel(
                        id="bi-4",
                        board_id="board-brand-identity",
                        slot_index=3,
                        url="/images/sora-print.svg",
                        alt="Sora studio architectural monograph print mockup",
                        caption="Editorial Print Spread",
                        label="04",
                        theme="light",
                    ),
                    BoardImageSlotModel(
                        id="bi-5",
                        board_id="board-brand-identity",
                        slot_index=4,
                        url="/images/miso-social.svg",
                        alt="Miso street kitchen social launch campaign",
                        caption="Campaign Visual Card",
                        label="05",
                        theme="dark",
                    ),
                    *[
                        BoardImageSlotModel(
                            id=f"bi-{i + 6}",
                            board_id="board-brand-identity",
                            slot_index=i + 5,
                            url=None,
                            alt=f"Identity 0{i + 6}",
                            caption=f"Identity 0{i + 6}",
                            label=f"0{i + 6}",
                            theme="dark",
                        )
                        for i in range(3)
                    ],
                ],
            ),
            (
                PortfolioBoardModel(
                    id="board-brand-flyer",
                    title="Brand Flyer",
                    category="Brand Flyer",
                    meta_label="CAMPAIGN",
                    meta_value="Brand Launch Campaigns",
                    layout="brand-flyer",
                    frame_color="white",
                    palette_json="[]",
                    sort_order=1,
                ),
                [
                    BoardImageSlotModel(
                        id="bf-1", board_id="board-brand-flyer", slot_index=0,
                        url="/images/miso-social.svg", alt="Miso campaign flyer",
                        caption="Campaign Post 01", label="01", theme="dark",
                    ),
                    BoardImageSlotModel(
                        id="bf-2", board_id="board-brand-flyer", slot_index=1,
                        url="/images/kora-roasters.jpg", alt="Kora launch flyer",
                        caption="Campaign Post 02", label="02", theme="dark",
                    ),
                    BoardImageSlotModel(
                        id="bf-3", board_id="board-brand-flyer", slot_index=2,
                        url="/images/sora-print.svg", alt="Sora exhibition flyer",
                        caption="Campaign Post 03", label="03", theme="light",
                    ),
                    BoardImageSlotModel(
                        id="bf-4", board_id="board-brand-flyer", slot_index=3,
                        url="/images/noori-jazz.svg", alt="Noori festival poster",
                        caption="Campaign Post 04", label="04", theme="dark",
                    ),
                    BoardImageSlotModel(
                        id="bf-5", board_id="board-brand-flyer", slot_index=4,
                        url="/images/tala-skincare.jpg", alt="Tala serum launch",
                        caption="Campaign Post 05", label="05", theme="dark",
                    ),
                    BoardImageSlotModel(
                        id="bf-6", board_id="board-brand-flyer", slot_index=5,
                        url="/images/velo-audio.jpg", alt="Velo release promo",
                        caption="Campaign Post 06", label="06", theme="dark",
                    ),
                    BoardImageSlotModel(
                        id="bf-extra-1", board_id="board-brand-flyer", slot_index=6,
                        url=None, alt="Flyer 07", caption="Flyer 07", label="Flyer 07", theme="dark",
                    ),
                    BoardImageSlotModel(
                        id="bf-extra-2", board_id="board-brand-flyer", slot_index=7,
                        url=None, alt="Flyer 08", caption="Flyer 08", label="Flyer 08", theme="dark",
                    ),
                    BoardImageSlotModel(
                        id="bf-extra-3", board_id="board-brand-flyer", slot_index=8,
                        url=None, alt="Flyer 09", caption="Flyer 09", label="Flyer 09", theme="dark",
                    ),
                    BoardImageSlotModel(
                        id="bf-extra-4", board_id="board-brand-flyer", slot_index=9,
                        url=None, alt="Flyer 10", caption="Flyer 10", label="Flyer 10", theme="dark",
                    ),
                ],
            ),
            (
                PortfolioBoardModel(
                    id="board-logo-dark",
                    title="Logo Design",
                    category="Logo Design",
                    meta_label="COLLECTION",
                    meta_value="Dark Monograms & Wordmarks",
                    layout="brand-flyer",
                    frame_color="white",
                    palette_json="[]",
                    sort_order=2,
                ),
                _make_slots(
                    "board-logo-dark",
                    "logo-dark",
                    ["KORA", "VELO", "SORA", "TALA", "MS", "NOORI", "MISO", "ARC", "INK"],
                    "dark",
                ),
            ),
            (
                PortfolioBoardModel(
                    id="board-logo-light",
                    title="Logo Design",
                    category="Logo Design",
                    meta_label="COLLECTION",
                    meta_value="Light Marks & Identity Icons",
                    layout="brand-flyer",
                    frame_color="black",
                    palette_json="[]",
                    sort_order=3,
                ),
                _make_slots(
                    "board-logo-light",
                    "logo-light",
                    ["MS.", "KORA", "SORA", "TALA", "MISO", "VELO", "NOORI", "ATELIER", "STUDIO"],
                    "light",
                ),
            ),
            (
                PortfolioBoardModel(
                    id="board-music-art",
                    title="Album/Music Arts",
                    category="Album/Music Arts",
                    meta_label="CATEGORY",
                    meta_value="Cover Art & Visualizers",
                    layout="brand-flyer",
                    frame_color="white",
                    palette_json="[]",
                    sort_order=4,
                ),
                [
                    BoardImageSlotModel(
                        id="ma-1", board_id="board-music-art", slot_index=0,
                        url="/images/noori-jazz.svg", alt="Noori Jazz Nights cover",
                        caption="Cover Art 01", label="01", theme="dark",
                    ),
                    BoardImageSlotModel(
                        id="ma-2", board_id="board-music-art", slot_index=1,
                        url="/images/velo-audio.jpg", alt="Midnight Pulse visual",
                        caption="Cover Art 02", label="02", theme="dark",
                    ),
                    *[
                        BoardImageSlotModel(
                            id=f"ma-extra-{i + 1}",
                            board_id="board-music-art",
                            slot_index=i + 2,
                            url=None,
                            alt=f"Cover 0{i + 3}",
                            caption=f"Cover 0{i + 3}",
                            label=f"Cover 0{i + 3}",
                            theme="dark",
                        )
                        for i in range(7)
                    ],
                ],
            ),
            (
                PortfolioBoardModel(
                    id="board-others",
                    title="Others",
                    category="Others",
                    meta_label="ARCHIVE",
                    meta_value="Illustrations & Posters",
                    layout="brand-flyer",
                    frame_color="white",
                    palette_json="[]",
                    sort_order=5,
                ),
                _make_slots(
                    "board-others",
                    "oth",
                    ["Art 01", "Art 02", "Art 03", "Art 04", "Art 05", "Art 06", "Art 07", "Art 08", "Art 09"],
                    "dark",
                ),
            ),
        ]

        for board, slots in boards:
            db.add(board)
            for slot in slots:
                db.add(slot)

    db.commit()
