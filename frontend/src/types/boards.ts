export interface BoardSlot {
  id: string;
  url: string | null; // Uploaded image URL / data URL (null shows clean editable slot placeholder)
  alt: string;
  caption?: string;
  label?: string; // Optional typographic mark when no photo uploaded yet
  theme?: "dark" | "light";
}

export type BoardLayout = "brand-identity" | "brand-flyer" | "grid-3x3";

export interface PortfolioBoard {
  id: string;
  title: string; // e.g. "Brand Identity", "Brand Flyer", "Logo Design", "Album/Music Arts", "Others"
  category: string;
  metaLabel: string; // e.g. "INDUSTRY", "CAMPAIGN", "COMPANY NAME"
  metaValue: string; // e.g. "Real Estate", "Mayur Sawant"
  layout: BoardLayout;
  frameColor: "white" | "black";
  slots: BoardSlot[];
  palette?: string[]; // Optional bottom-right swatch strip (like Brand Identity board)
}

export interface SiteProfile {
  name: string;
  brandTag: string;
  roles: string;
  year: string;
  email: string;
  whatsapp: string;
  instagram: string;
  behance: string;
  linkedin?: string;
  portraitUrl: string | null;
  heroImageUrl?: string | null;
}

export interface EnquiryItem {
  id: string;
  name: string;
  email: string;
  projectType: string;
  budgetRange: string;
  message: string;
  createdAt: string;
}
