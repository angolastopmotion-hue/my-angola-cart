import type { ThemePatch } from "@/lib/storeTheme";
import type { TemplateComponent } from "./types";

import AngolaMarket from "./templates/AngolaMarket";
import MinimalStore from "./templates/MinimalStore";
import Fashion from "./templates/Fashion";
import DarkPremium from "./templates/DarkPremium";
import PromocaoExpress from "./templates/PromocaoExpress";
import TechStore from "./templates/TechStore";
import Beauty from "./templates/Beauty";
import Supermarket from "./templates/Supermarket";
import RestaurantDelivery from "./templates/RestaurantDelivery";
import WhatsappShop from "./templates/WhatsappShop";

export type TemplateMeta = {
  id: string;
  name: string;
  description: string;
  ideal: string;
  accent: string;
  defaults: ThemePatch;
  Component: TemplateComponent;
};

export const TEMPLATES: TemplateMeta[] = [
  {
    id: "angola-market",
    name: "Mercado Brasil",
    description: "Marketplace completo com pesquisa, categorias, banner e secções de destaques.",
    ideal: "Lojas gerais com muitos produtos",
    accent: "#087f5b",
    defaults: { colors: { primary: "#087f5b", secondary: "#f4c542", button: "#087f5b", price: "#087f5b", background: "#f7faf9", text: "#1f1a17" }, products: { perRow: 4 } },
    Component: AngolaMarket,
  },
  {
    id: "minimal-store",
    name: "Essencial",
    description: "Muito espaço em branco, imagens grandes e tipografia sóbria.",
    ideal: "Moda, decoração e produtos premium",
    accent: "#111827",
    defaults: { colors: { primary: "#111827", secondary: "#e5e7eb", button: "#111827", price: "#111827", background: "#ffffff", text: "#111827" }, font: "inter", headingFont: "inter", products: { perRow: 3 } },
    Component: MinimalStore,
  },
  {
    id: "fashion",
    name: "Moda Editorial",
    description: "Hero de impacto, colecções, badges de novidade e galeria visual.",
    ideal: "Roupas, calçado e acessórios",
    accent: "#8b2d5c",
    defaults: { colors: { primary: "#8b2d5c", secondary: "#f2e3ea", button: "#8b2d5c", price: "#8b2d5c", background: "#fffafc", text: "#231018" }, headingFont: "playfair", products: { perRow: 3 } },
    Component: Fashion,
  },
  {
    id: "dark-premium",
    name: "Signature",
    description: "Tema escuro cinematográfico com cartões de luxo e contraste forte.",
    ideal: "Perfumes, relógios, joias e eletrônica",
    accent: "#e8c37a",
    defaults: { colors: { primary: "#e8c37a", secondary: "#2a2a2e", button: "#e8c37a", price: "#e8c37a", background: "#111114", text: "#f4f2ee" }, headingFont: "playfair", products: { perRow: 4 } },
    Component: DarkPremium,
  },
  {
    id: "promocao-express",
    name: "Promoção Express",
    description: "Barra de promoções, descontos destacados e chamadas grandes para acção.",
    ideal: "Vendedores focados em campanhas",
    accent: "#e4572e",
    defaults: { colors: { primary: "#e4572e", secondary: "#ffd166", button: "#e4572e", price: "#d62828", background: "#fffdf7", text: "#20160f" }, products: { perRow: 4 } },
    Component: PromocaoExpress,
  },
  {
    id: "tech-store",
    name: "Conecta Tech",
    description: "Pesquisa no topo, categorias técnicas e cartões com especificações.",
    ideal: "Celulares, computadores e gadgets",
    accent: "#1e5f9f",
    defaults: { colors: { primary: "#1e5f9f", secondary: "#7fc4ec", button: "#1e5f9f", price: "#1e5f9f", background: "#f5f9fd", text: "#10202f" }, font: "space", headingFont: "space", products: { perRow: 4 } },
    Component: TechStore,
  },
  {
    id: "beauty",
    name: "Beleza Boutique",
    description: "Estética delicada, imagens grandes e colecções de beleza.",
    ideal: "Cosméticos, perfumes e maquilhagem",
    accent: "#c2437a",
    defaults: { colors: { primary: "#c2437a", secondary: "#f7d9e4", button: "#c2437a", price: "#c2437a", background: "#fff8fa", text: "#2b1620" }, headingFont: "playfair", products: { perRow: 3 } },
    Component: Beauty,
  },
  {
    id: "supermarket",
    name: "Mercado de Bairro",
    description: "Grelha compacta, categorias visíveis e navegação rápida para muitos produtos.",
    ideal: "Mercearias, minimercados e mercados",
    accent: "#2e7d32",
    defaults: { colors: { primary: "#2e7d32", secondary: "#ffcc33", button: "#2e7d32", price: "#2e7d32", background: "#f7fbf6", text: "#16240f" }, products: { perRow: 5 } },
    Component: Supermarket,
  },
  {
    id: "restaurant",
    name: "Cardápio & Delivery",
    description: "Cardápio com hero do restaurante, horário, entrega e pratos populares.",
    ideal: "Restaurantes, pizzarias e delivery",
    accent: "#b3541e",
    defaults: { colors: { primary: "#b3541e", secondary: "#f6e3c5", button: "#b3541e", price: "#b3541e", background: "#fffaf3", text: "#241609" }, headingFont: "playfair", products: { perRow: 3 } },
    Component: RestaurantDelivery,
  },
  {
    id: "whatsapp-shop",
    name: "Venda Direta",
    description: "Pedido direto pelo WhatsApp em cada produto, com botão flutuante permanente.",
    ideal: "Quem vende sobretudo por conversa",
    accent: "#128c7e",
    defaults: { colors: { primary: "#128c7e", secondary: "#25d366", button: "#128c7e", price: "#128c7e", background: "#f6fbf8", text: "#122019" }, products: { perRow: 3 } },
    Component: WhatsappShop,
  },
];

export const DEFAULT_TEMPLATE_ID = "angola-market";

export function getTemplate(id: string | null | undefined): TemplateMeta {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0] ?? { id: DEFAULT_TEMPLATE_ID, name: "Mercado Brasil", description: "", ideal: "", accent: "", defaults: {}, Component: AngolaMarket };
}
