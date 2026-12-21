-- Run this in Neon Console -> SQL Editor (database: neondb)
-- Creates all tables + seeds default profile, 6 portfolio boards, and 50 image slots.
-- NOTE: admin_users is auto-seeded safely by the FastAPI backend on startup using ADMIN_USERNAME / ADMIN_PASSWORD from backend/.env.

CREATE TABLE IF NOT EXISTS admin_users (
    id              VARCHAR(64) PRIMARY KEY,
    username        VARCHAR(120) UNIQUE NOT NULL,
    password_hash   TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
    id              VARCHAR(64) PRIMARY KEY,
    admin_id        VARCHAR(64) NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    token_jti       VARCHAR(128) UNIQUE NOT NULL,
    expires_at      TIMESTAMPTZ NOT NULL,
    revoked_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_profile (
    id              VARCHAR(64) PRIMARY KEY,
    name            VARCHAR(120) NOT NULL,
    brand_tag       VARCHAR(120) NOT NULL,
    roles           VARCHAR(255) NOT NULL,
    year            VARCHAR(16) NOT NULL,
    email           VARCHAR(180) NOT NULL,
    whatsapp        VARCHAR(60) NOT NULL,
    instagram       VARCHAR(120) NOT NULL,
    behance         VARCHAR(180) NOT NULL,
    linkedin        VARCHAR(220) NOT NULL DEFAULT '',
    portrait_url    TEXT,
    hero_image_url  TEXT,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portfolio_boards (
    id              VARCHAR(64) PRIMARY KEY,
    title           VARCHAR(140) NOT NULL,
    category        VARCHAR(120) NOT NULL,
    meta_label      VARCHAR(80) NOT NULL DEFAULT 'CATEGORY',
    meta_value      VARCHAR(200) NOT NULL DEFAULT '',
    layout          VARCHAR(32) NOT NULL DEFAULT 'grid-3x3' CHECK (layout IN ('brand-identity', 'brand-flyer', 'grid-3x3')),
    frame_color     VARCHAR(16) NOT NULL DEFAULT 'white' CHECK (frame_color IN ('white', 'black')),
    palette_json    TEXT NOT NULL DEFAULT '[]',
    sort_order      INT NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS board_image_slots (
    id              VARCHAR(64) PRIMARY KEY,
    board_id        VARCHAR(64) NOT NULL REFERENCES portfolio_boards(id) ON DELETE CASCADE,
    slot_index      INT NOT NULL,
    url             TEXT,
    alt             VARCHAR(255) NOT NULL DEFAULT '',
    caption         VARCHAR(255) NOT NULL DEFAULT '',
    label           VARCHAR(80) NOT NULL DEFAULT '',
    theme           VARCHAR(16) NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (board_id, slot_index)
);

CREATE TABLE IF NOT EXISTS enquiries (
    id              VARCHAR(64) PRIMARY KEY,
    name            VARCHAR(140) NOT NULL,
    email           VARCHAR(180) NOT NULL,
    project_type    VARCHAR(120) NOT NULL DEFAULT '',
    budget_range    VARCHAR(120) NOT NULL DEFAULT '',
    message         TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS uploaded_media (
    id              VARCHAR(64) PRIMARY KEY,
    filename        VARCHAR(255) NOT NULL DEFAULT '',
    content_type    VARCHAR(120) NOT NULL,
    data            BYTEA NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed site profile (edit in /admin anytime)
INSERT INTO site_profile (id, name, brand_tag, roles, year, email, whatsapp, instagram, behance, linkedin, portrait_url, hero_image_url)
VALUES (
    'default',
    'Mayur Sawant',
    'MAYUR SAWANT',
    'Graphic Designer | UI/UX | Brand Identity',
    '2026',
    'mayursawant0517@gmail.com',
    '+91 98765 43210',
    '@mayursawant.design',
    'behance.net/mayursawant',
    'linkedin.com/in/mayursawant',
    NULL,
    '/images/hero-folder-hand.png'
)
ON CONFLICT (id) DO NOTHING;

-- Seed 6 default portfolio boards
INSERT INTO portfolio_boards (id, title, category, meta_label, meta_value, layout, frame_color, palette_json, sort_order) VALUES
('board-brand-identity', 'Brand Identity',   'Brand Identity',   'INDUSTRY',   'Coffee & Botanicals',          'brand-identity', 'white', '["#2E5339","#A86C3A","#070708"]', 0),
('board-brand-flyer',    'Brand Flyer',      'Brand Flyer',      'CAMPAIGN',   'Brand Launch Campaigns',       'brand-flyer',    'white', '[]',                              1),
('board-logo-dark',      'Logo Design',      'Logo Design',      'COLLECTION', 'Dark Monograms & Wordmarks',   'grid-3x3',       'white', '[]',                              2),
('board-logo-light',     'Logo Design',      'Logo Design',      'COLLECTION', 'Light Marks & Identity Icons', 'grid-3x3',       'black', '[]',                              3),
('board-music-art',      'Album/Music Arts', 'Album/Music Arts', 'CATEGORY',   'Cover Art & Visualizers',      'grid-3x3',       'white', '[]',                              4),
('board-others',         'Others',           'Others',           'ARCHIVE',    'Illustrations & Posters',      'grid-3x3',       'white', '[]',                              5)
ON CONFLICT (id) DO NOTHING;

-- Seed 50 independent image slots
INSERT INTO board_image_slots (id, board_id, slot_index, url, alt, caption, label, theme) VALUES
('bi-1', 'board-brand-identity', 0, '/images/kora-roasters.jpg', 'Kora Coffee Roasters packaging mockup', 'Packaging & Signage System', '01', 'dark'),
('bi-2', 'board-brand-identity', 1, '/images/velo-audio.jpg',    'Velo spatial audio mobile UI presentation', 'Digital Touchpoint UI', '02', 'dark'),
('bi-3', 'board-brand-identity', 2, '/images/tala-skincare.jpg', 'Tala botanical skincare amber bottle and box mockup', 'Box & Bottle Direction', '03', 'dark'),
('bi-4', 'board-brand-identity', 3, '/images/sora-print.svg',    'Sora studio architectural monograph print mockup', 'Editorial Print Spread', '04', 'light'),
('bi-5', 'board-brand-identity', 4, '/images/miso-social.svg',   'Miso street kitchen social launch campaign', 'Campaign Visual Card', '05', 'dark'),
('bi-6', 'board-brand-identity', 5, NULL, 'Identity 06', 'Identity 06', '06', 'dark'),
('bi-7', 'board-brand-identity', 6, NULL, 'Identity 07', 'Identity 07', '07', 'dark'),
('bi-8', 'board-brand-identity', 7, NULL, 'Identity 08', 'Identity 08', '08', 'dark'),

('bf-1',       'board-brand-flyer', 0, '/images/miso-social.svg',   'Miso campaign flyer',    'Campaign Post 01', '01',       'dark'),
('bf-2',       'board-brand-flyer', 1, '/images/kora-roasters.jpg', 'Kora launch flyer',      'Campaign Post 02', '02',       'dark'),
('bf-3',       'board-brand-flyer', 2, '/images/sora-print.svg',    'Sora exhibition flyer',  'Campaign Post 03', '03',       'light'),
('bf-4',       'board-brand-flyer', 3, '/images/noori-jazz.svg',    'Noori festival poster',  'Campaign Post 04', '04',       'dark'),
('bf-5',       'board-brand-flyer', 4, '/images/tala-skincare.jpg', 'Tala serum launch',      'Campaign Post 05', '05',       'dark'),
('bf-6',       'board-brand-flyer', 5, '/images/velo-audio.jpg',    'Velo release promo',     'Campaign Post 06', '06',       'dark'),
('bf-extra-1', 'board-brand-flyer', 6, NULL, 'Flyer 07', 'Flyer 07', 'Flyer 07', 'dark'),
('bf-extra-2', 'board-brand-flyer', 7, NULL, 'Flyer 08', 'Flyer 08', 'Flyer 08', 'dark'),
('bf-extra-3', 'board-brand-flyer', 8, NULL, 'Flyer 09', 'Flyer 09', 'Flyer 09', 'dark'),
('bf-extra-4', 'board-brand-flyer', 9, NULL, 'Flyer 10', 'Flyer 10', 'Flyer 10', 'dark'),

('logo-dark-1', 'board-logo-dark', 0, NULL, 'KORA artwork slot 1',  'KORA',  'KORA',  'dark'),
('logo-dark-2', 'board-logo-dark', 1, NULL, 'VELO artwork slot 2',  'VELO',  'VELO',  'dark'),
('logo-dark-3', 'board-logo-dark', 2, NULL, 'SORA artwork slot 3',  'SORA',  'SORA',  'dark'),
('logo-dark-4', 'board-logo-dark', 3, NULL, 'TALA artwork slot 4',  'TALA',  'TALA',  'dark'),
('logo-dark-5', 'board-logo-dark', 4, NULL, 'MS artwork slot 5',    'MS',    'MS',    'dark'),
('logo-dark-6', 'board-logo-dark', 5, NULL, 'NOORI artwork slot 6', 'NOORI', 'NOORI', 'dark'),
('logo-dark-7', 'board-logo-dark', 6, NULL, 'MISO artwork slot 7',  'MISO',  'MISO',  'dark'),
('logo-dark-8', 'board-logo-dark', 7, NULL, 'ARC artwork slot 8',   'ARC',   'ARC',   'dark'),
('logo-dark-9', 'board-logo-dark', 8, NULL, 'INK artwork slot 9',   'INK',   'INK',   'dark'),

('logo-light-1', 'board-logo-light', 0, NULL, 'MS. artwork slot 1',     'MS.',     'MS.',     'light'),
('logo-light-2', 'board-logo-light', 1, NULL, 'KORA artwork slot 2',    'KORA',    'KORA',    'light'),
('logo-light-3', 'board-logo-light', 2, NULL, 'SORA artwork slot 3',    'SORA',    'SORA',    'light'),
('logo-light-4', 'board-logo-light', 3, NULL, 'TALA artwork slot 4',    'TALA',    'TALA',    'light'),
('logo-light-5', 'board-logo-light', 4, NULL, 'MISO artwork slot 5',    'MISO',    'MISO',    'light'),
('logo-light-6', 'board-logo-light', 5, NULL, 'VELO artwork slot 6',    'VELO',    'VELO',    'light'),
('logo-light-7', 'board-logo-light', 6, NULL, 'NOORI artwork slot 7',   'NOORI',   'NOORI',   'light'),
('logo-light-8', 'board-logo-light', 7, NULL, 'ATELIER artwork slot 8', 'ATELIER', 'ATELIER', 'light'),
('logo-light-9', 'board-logo-light', 8, NULL, 'STUDIO artwork slot 9',  'STUDIO',  'STUDIO',  'light'),

('ma-1',       'board-music-art', 0, '/images/noori-jazz.svg', 'Noori Jazz Nights cover', 'Cover Art 01', '01', 'dark'),
('ma-2',       'board-music-art', 1, '/images/velo-audio.jpg', 'Midnight Pulse visual',   'Cover Art 02', '02', 'dark'),
('ma-extra-1', 'board-music-art', 2, NULL, 'Cover 03', 'Cover 03', 'Cover 03', 'dark'),
('ma-extra-2', 'board-music-art', 3, NULL, 'Cover 04', 'Cover 04', 'Cover 04', 'dark'),
('ma-extra-3', 'board-music-art', 4, NULL, 'Cover 05', 'Cover 05', 'Cover 05', 'dark'),
('ma-extra-4', 'board-music-art', 5, NULL, 'Cover 06', 'Cover 06', 'Cover 06', 'dark'),
('ma-extra-5', 'board-music-art', 6, NULL, 'Cover 07', 'Cover 07', 'Cover 07', 'dark'),
('ma-extra-6', 'board-music-art', 7, NULL, 'Cover 08', 'Cover 08', 'Cover 08', 'dark'),
('ma-extra-7', 'board-music-art', 8, NULL, 'Cover 09', 'Cover 09', 'Cover 09', 'dark'),

('oth-1', 'board-others', 0, NULL, 'Art 01 artwork slot 1', 'Art 01', 'Art 01', 'dark'),
('oth-2', 'board-others', 1, NULL, 'Art 02 artwork slot 2', 'Art 02', 'Art 02', 'dark'),
('oth-3', 'board-others', 2, NULL, 'Art 03 artwork slot 3', 'Art 03', 'Art 03', 'dark'),
('oth-4', 'board-others', 3, NULL, 'Art 04 artwork slot 4', 'Art 04', 'Art 04', 'dark'),
('oth-5', 'board-others', 4, NULL, 'Art 05 artwork slot 5', 'Art 05', 'Art 05', 'dark'),
('oth-6', 'board-others', 5, NULL, 'Art 06 artwork slot 6', 'Art 06', 'Art 06', 'dark'),
('oth-7', 'board-others', 6, NULL, 'Art 07 artwork slot 7', 'Art 07', 'Art 07', 'dark'),
('oth-8', 'board-others', 7, NULL, 'Art 08 artwork slot 8', 'Art 08', 'Art 08', 'dark'),
('oth-9', 'board-others', 8, NULL, 'Art 09 artwork slot 9', 'Art 09', 'Art 09', 'dark')
ON CONFLICT (id) DO NOTHING;
