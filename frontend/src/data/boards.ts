import type { PortfolioBoard, SiteProfile } from "@/types/boards";

export const DEFAULT_PROFILE: SiteProfile = {
  name: "Mayur Sawant",
  brandTag: "MAYUR SAWANT",
  roles: "Graphic Designer | UI/UX | Brand Identity",
  year: "2026",
  email: "hello@mayursawant.design",
  whatsapp: "+91 98765 43210",
  instagram: "@mayursawant.design",
  behance: "behance.net/mayursawant",
  portraitUrl: null,
  heroImageUrl: "/images/hero-folder-hand.png",
};

function makeSlots(prefix: string, labels: string[], theme: "dark" | "light" = "dark") {
  return labels.map((label, idx) => ({
    id: `${prefix}-${idx + 1}`,
    url: null,
    alt: `${label} artwork slot ${idx + 1}`,
    caption: label,
    label,
    theme,
  }));
}

/**
 * Exact multi-board presentation structure matching the uploaded reference layout.
 * Every single slot is an independent image unit editable separately inside /admin.
 * Pre-seeded with your 3 generated mockups + 3 vector artworks + crisp clean placeholders
 * ready for one-by-one image uploads in /admin.
 */
export const DEFAULT_BOARDS: PortfolioBoard[] = [
  {
    id: "board-brand-identity",
    title: "Brand Identity",
    category: "Brand Identity",
    metaLabel: "INDUSTRY",
    metaValue: "Coffee & Botanicals",
    layout: "brand-identity",
    frameColor: "white",
    palette: ["#2E5339", "#A86C3A", "#070708"],
    slots: [
      {
        id: "bi-1",
        url: "/images/kora-roasters.jpg",
        alt: "Kora Coffee Roasters matte tin and bag packaging mockup",
        caption: "Packaging & Signage System",
        theme: "dark",
      },
      {
        id: "bi-2",
        url: "/images/velo-audio.jpg",
        alt: "Velo spatial audio mobile UI presentation",
        caption: "Digital Touchpoint UI",
        theme: "dark",
      },
      {
        id: "bi-3",
        url: "/images/tala-skincare.jpg",
        alt: "Tala botanical skincare amber bottle and box mockup",
        caption: "Box & Bottle Direction",
        theme: "dark",
      },
      {
        id: "bi-4",
        url: "/images/sora-print.svg",
        alt: "Sora studio architectural monograph print mockup",
        caption: "Editorial Print Spread",
        theme: "light",
      },
      {
        id: "bi-5",
        url: "/images/miso-social.svg",
        alt: "Miso street kitchen social launch campaign",
        caption: "Campaign Visual Card",
        theme: "dark",
      },
      ...makeSlots("bi-extra", ["Identity 06", "Identity 07", "Identity 08"], "dark"),
    ],
  },
  {
    id: "board-brand-flyer",
    title: "Brand Flyer",
    category: "Brand Flyer",
    metaLabel: "CAMPAIGN",
    metaValue: "Upload Flyer Posts Separately",
    layout: "brand-flyer",
    frameColor: "white",
    slots: [
      {
        id: "bf-1",
        url: "/images/miso-social.svg",
        alt: "Miso campaign flyer",
        caption: "Campaign Post 01",
        theme: "dark",
      },
      {
        id: "bf-2",
        url: "/images/kora-roasters.jpg",
        alt: "Kora launch flyer",
        caption: "Campaign Post 02",
        theme: "dark",
      },
      {
        id: "bf-3",
        url: "/images/sora-print.svg",
        alt: "Sora exhibition flyer",
        caption: "Campaign Post 03",
        theme: "light",
      },
      {
        id: "bf-4",
        url: "/images/noori-jazz.svg",
        alt: "Noori festival poster",
        caption: "Campaign Post 04",
        theme: "dark",
      },
      {
        id: "bf-5",
        url: "/images/tala-skincare.jpg",
        alt: "Tala serum launch",
        caption: "Campaign Post 05",
        theme: "dark",
      },
      {
        id: "bf-6",
        url: "/images/velo-audio.jpg",
        alt: "Velo release promo",
        caption: "Campaign Post 06",
        theme: "dark",
      },
      ...makeSlots("bf-extra", ["Flyer 07", "Flyer 08", "Flyer 09", "Flyer 10"], "dark"),
    ],
  },
  {
    id: "board-logo-dark",
    title: "Logo Design",
    category: "Logo Design",
    metaLabel: "COLLECTION",
    metaValue: "Dark Monograms & Wordmarks",
    layout: "brand-flyer",
    frameColor: "white",
    slots: makeSlots(
      "logo-dark",
      ["KORA", "VELO", "SORA", "TALA", "MS", "NOORI", "MISO", "ARC", "INK"],
      "dark"
    ),
  },
  {
    id: "board-logo-light",
    title: "Logo Design",
    category: "Logo Design",
    metaLabel: "COLLECTION",
    metaValue: "Light Marks & Identity Icons",
    layout: "brand-flyer",
    frameColor: "black",
    slots: makeSlots(
      "logo-light",
      ["MS.", "KORA", "SORA", "TALA", "MISO", "VELO", "NOORI", "ATELIER", "STUDIO"],
      "light"
    ),
  },
  {
    id: "board-music-art",
    title: "Album/Music Arts",
    category: "Album/Music Arts",
    metaLabel: "CATEGORY",
    metaValue: "Cover Art & Visualizers",
    layout: "brand-flyer",
    frameColor: "white",
    slots: [
      {
        id: "ma-1",
        url: "/images/noori-jazz.svg",
        alt: "Noori Jazz Nights cover",
        caption: "Cover Art 01",
        theme: "dark",
      },
      {
        id: "ma-2",
        url: "/images/velo-audio.jpg",
        alt: "Midnight Pulse visual",
        caption: "Cover Art 02",
        theme: "dark",
      },
      ...makeSlots(
        "ma-extra",
        ["Cover 03", "Cover 04", "Cover 05", "Cover 06", "Cover 07", "Cover 08", "Cover 09"],
        "dark"
      ),
    ],
  },
  {
    id: "board-others",
    title: "Others",
    category: "Others",
    metaLabel: "ARCHIVE",
    metaValue: "Illustrations & Posters",
    layout: "brand-flyer",
    frameColor: "white",
    slots: makeSlots(
      "oth",
      ["Art 01", "Art 02", "Art 03", "Art 04", "Art 05", "Art 06", "Art 07", "Art 08", "Art 09"],
      "dark"
    ),
  },
];
