import type { CSSProperties } from "react";

export type FontKey = "sora" | "manrope" | "playfair" | "poppins" | "space" | "inter";

export const FONTS: { key: FontKey; label: string; stack: string }[] = [
  { key: "manrope", label: "Manrope (moderna)", stack: '"Manrope", ui-sans-serif, system-ui, sans-serif' },
  { key: "sora", label: "Sora (forte)", stack: '"Sora", ui-sans-serif, system-ui, sans-serif' },
  { key: "poppins", label: "Poppins (amigável)", stack: '"Poppins", ui-sans-serif, system-ui, sans-serif' },
  { key: "inter", label: "Inter (neutra)", stack: '"Inter", ui-sans-serif, system-ui, sans-serif' },
  { key: "space", label: "Space Grotesk (tech)", stack: '"Space Grotesk", ui-sans-serif, system-ui, sans-serif' },
  { key: "playfair", label: "Playfair Display (elegante)", stack: '"Playfair Display", ui-serif, Georgia, serif' },
];

export type ThemeColors = {
  primary: string;
  secondary: string;
  button: string;
  text: string;
  background: string;
  price: string;
};

export type StoreTheme = {
  slogan: string;
  logoUrl: string;
  faviconUrl: string;
  colors: ThemeColors;
  font: FontKey;
  headingFont: FontKey;
  banner: {
    imageUrl: string;
    title: string;
    subtitle: string;
    ctaText: string;
    ctaLink: string;
  };
  products: {
    perRow: 2 | 3 | 4 | 5;
    showOldPrice: boolean;
    showDiscount: boolean;
    showStock: boolean;
    showBadges: boolean;
    order: "recentes" | "nome" | "preco-asc" | "preco-desc";
  };
  categories: {
    show: boolean;
    featured: string[];
  };
  whatsapp: {
    number: string;
    message: string;
    buttonText: string;
    floating: boolean;
  };
};

export const DEFAULT_THEME: StoreTheme = {
  slogan: "",
  logoUrl: "",
  faviconUrl: "",
  colors: {
    primary: "#c0392b",
    secondary: "#f4c542",
    button: "#c0392b",
    text: "#1f1a17",
    background: "#fdfaf5",
    price: "#c0392b",
  },
  font: "manrope",
  headingFont: "sora",
  banner: {
    imageUrl: "",
    title: "",
    subtitle: "",
    ctaText: "Ver produtos",
    ctaLink: "",
  },
  products: {
    perRow: 4,
    showOldPrice: true,
    showDiscount: true,
    showStock: true,
    showBadges: true,
    order: "recentes",
  },
  categories: { show: true, featured: [] },
  whatsapp: { number: "", message: "", buttonText: "Pedir pelo WhatsApp", floating: true },
};

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };
export type ThemePatch = DeepPartial<StoreTheme>;

export function mergeTheme(...patches: (ThemePatch | null | undefined)[]): StoreTheme {
  let out: StoreTheme = structuredClone(DEFAULT_THEME);
  for (const patch of patches) {
    if (!patch || typeof patch !== "object") continue;
    out = {
      ...out,
      ...patch,
      colors: { ...out.colors, ...(patch.colors ?? {}) },
      banner: { ...out.banner, ...(patch.banner ?? {}) },
      products: { ...out.products, ...(patch.products ?? {}) },
      categories: { ...out.categories, ...(patch.categories ?? {}) },
      whatsapp: { ...out.whatsapp, ...(patch.whatsapp ?? {}) },
    } as StoreTheme;
  }
  return out;
}

function stack(key: FontKey): string {
  return FONTS.find((f) => f.key === key)?.stack ?? '"Manrope", ui-sans-serif, system-ui, sans-serif';
}

/** Variáveis CSS aplicadas ao contentor da loja — usadas por todos os templates. */
export function themeStyle(theme: StoreTheme): CSSProperties {
  return {
    ["--sf-primary" as string]: theme.colors.primary,
    ["--sf-secondary" as string]: theme.colors.secondary,
    ["--sf-button" as string]: theme.colors.button,
    ["--sf-text" as string]: theme.colors.text,
    ["--sf-bg" as string]: theme.colors.background,
    ["--sf-price" as string]: theme.colors.price,
    ["--sf-font" as string]: stack(theme.font),
    ["--sf-heading" as string]: stack(theme.headingFont),
    ["--sf-button-text" as string]: buttonTextColor(theme.colors.button),
    fontFamily: "var(--sf-font)",
    backgroundColor: "var(--sf-bg)",
    color: "var(--sf-text)",
  };
}

export const COLOR_PRESETS: { label: string; colors: ThemeColors }[] = [
  {
    label: "Brasil",
    colors: { primary: "#c0392b", secondary: "#f4c542", button: "#c0392b", text: "#1f1a17", background: "#fdfaf5", price: "#c0392b" },
  },
  {
    label: "Noite",
    colors: { primary: "#e8c37a", secondary: "#2a2a2e", button: "#e8c37a", text: "#f4f2ee", background: "#111114", price: "#e8c37a" },
  },
  {
    label: "Verde WhatsApp",
    colors: { primary: "#128c7e", secondary: "#25d366", button: "#128c7e", text: "#122019", background: "#f6fbf8", price: "#128c7e" },
  },
  {
    label: "Oceano",
    colors: { primary: "#1e5f9f", secondary: "#7fc4ec", button: "#1e5f9f", text: "#10202f", background: "#f5f9fd", price: "#1e5f9f" },
  },
  {
    label: "Rosa Beauty",
    colors: { primary: "#c2437a", secondary: "#f7d9e4", button: "#c2437a", text: "#2b1620", background: "#fff8fa", price: "#c2437a" },
  },
  {
    label: "Grafite",
    colors: { primary: "#111827", secondary: "#e5e7eb", button: "#111827", text: "#111827", background: "#ffffff", price: "#111827" },
  },
];

export function buttonTextColor(color: string): string {
 const hex = color.replace("#", "");
 if (!/^[a-f0-9]{6}$/i.test(hex)) return "var(--primary-foreground)";
 const channels = [0,2,4].map((i) => parseInt(hex.slice(i,i+2),16)/255).map((v) => v <= 0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4);
 const l = (channels[0] ?? 0)*0.2126 + (channels[1] ?? 0)*0.7152 + (channels[2] ?? 0)*0.0722;
 return l > 0.179 ? "var(--ink)" : "var(--primary-foreground)";
}
