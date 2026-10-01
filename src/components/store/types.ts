import type { StoreTheme } from "@/lib/storeTheme";

export type StoreProduct = {
  id: string;
  name: string;
  description: string | null;
  price_kz: number;
  promo_price_kz: number | null;
  stock: number;
  image_url: string | null;
  category: string | null;
  external_link: string | null;
  checkout_url: string | null;
  youtube_url: string | null;
};

export type StoreInfo = {
  id: string;
  name: string;
  slug: string;
  whatsapp: string;
  description: string | null;
  logo_url: string | null;
  slogan: string | null;
  address?: string | null;
  city?: string | null;
  province?: string | null;
  map_url?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  opening_hours?: unknown;
  location_note?: string | null;
  show_location?: boolean | null;
};


export type SortKey = "recentes" | "nome" | "preco-asc" | "preco-desc";

export type StorefrontCtx = {
  store: StoreInfo;
  theme: StoreTheme;
  preview: boolean;
  /** Todos os produtos activos da loja. */
  products: StoreProduct[];
  /** Produtos após pesquisa, categoria e ordenação. */
  catalog: StoreProduct[];
  /** Fatia visível do catálogo (carregamento progressivo). */
  visible: StoreProduct[];
  hasMore: boolean;
  showMore: () => void;
  categories: string[];
  category: string | null;
  setCategory: (c: string | null) => void;
  search: string;
  setSearch: (s: string) => void;
  sort: SortKey;
  setSort: (s: SortKey) => void;
  promos: StoreProduct[];
  bestSellers: StoreProduct[];
  recent: StoreProduct[];
  itemCount: number;
  total: number;
  quantityOf: (id: string) => number;
  addToCart: (p: StoreProduct) => void;
  setQty: (p: StoreProduct, qty: number) => void;
  openCart: () => void;
  openProduct: (p: StoreProduct) => void;
  orderOnWhatsapp: (p: StoreProduct) => void;
  whatsappLink: string;
};

export type TemplateComponent = (props: { ctx: StorefrontCtx }) => React.ReactElement;
