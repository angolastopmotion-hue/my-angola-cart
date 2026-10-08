export type OrderStatus = "novo" | "confirmado" | "pago" | "enviado" | "entregue" | "cancelado";

export const ORDER_FLOW: OrderStatus[] = ["novo", "confirmado", "pago", "enviado", "entregue"];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  novo: "Novo",
  confirmado: "Confirmado",
  pago: "Pago",
  enviado: "Enviado",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const STATUS_CLASS: Record<OrderStatus, string> = {
  novo: "bg-secondary text-secondary-foreground",
  confirmado: "bg-accent/25 text-accent-foreground",
  pago: "bg-whatsapp/20 text-foreground",
  enviado: "bg-primary/15 text-primary",
  entregue: "bg-whatsapp text-whatsapp-foreground",
  cancelado: "bg-destructive/15 text-destructive",
};

const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** Formata valores em reais (R$). Os campos *_kz guardam o valor em reais. */
export function formatBRL(value: number | string | null | undefined): string {
  const n = typeof value === "string" ? Number(value) : (value ?? 0);
  return brlFormatter.format(Number.isFinite(n) ? n : 0);
}

/** Converte "1.234,56", "10,90" ou "10.90" em número. Devolve NaN se inválido. */
export function parseMoney(raw: string | number | null | undefined): number {
  if (typeof raw === "number") return raw;
  const t = (raw ?? "").toString().trim().replace(/[R$\s]/g, "");
  if (!t) return NaN;
  const norm = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  return /^-?\d+(\.\d+)?$/.test(norm) ? Number(norm) : NaN;
}

/** @deprecated nome antigo — mantém compatibilidade; formata em R$. */
export const formatKz = formatBRL;

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/** Normaliza para o formato do WhatsApp (Brasil, código 55, por padrão). */
export function normalizeWhatsapp(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.replace(/^0+/, "");
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

/** Valida celular/telefone brasileiro com DDD (10 ou 11 dígitos), aceitando +55. */
export function isValidBrPhone(raw: string): boolean {
  const n = normalizeWhatsapp(raw);
  return /^55\d{10,11}$/.test(n);
}

export function waLink(phone: string, message: string): string {
  return `https://wa.me/${normalizeWhatsapp(phone)}?text=${encodeURIComponent(message)}`;
}

export type CartLine = {
  productId: string;
  name: string;
  unitPrice: number;
  quantity: number;
};

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
}

export function effectivePrice(p: { price_kz: number | string; promo_price_kz: number | string | null }): number {
  const promo = p.promo_price_kz === null ? null : Number(p.promo_price_kz);
  const base = Number(p.price_kz);
  return promo !== null && promo > 0 && promo < base ? promo : base;
}

export function buildOrderMessage(args: {
  storeName: string;
  orderNumber: number | string;
  customerName: string;
  customerPhone: string;
  address: string;
  notes: string;
  lines: CartLine[];
}): string {
  const items = args.lines
    .map((l) => `• ${l.quantity}x ${l.name} — ${formatKz(l.unitPrice * l.quantity)}`)
    .join("\n");
  return [
    `*Novo pedido #${args.orderNumber}* — ${args.storeName}`,
    "",
    items,
    "",
    `*Total: ${formatKz(cartTotal(args.lines))}*`,
    "",
    `Cliente: ${args.customerName}`,
    `Telefone: ${args.customerPhone}`,
    args.address ? `Entrega: ${args.address}` : "",
    args.notes ? `Nota: ${args.notes}` : "",
    "",
    "Enviado por VendaZap",
  ]
    .filter(Boolean)
    .join("\n");
}
