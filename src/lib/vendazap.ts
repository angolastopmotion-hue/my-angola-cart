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

const kzFormatter = new Intl.NumberFormat("pt-AO", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatKz(value: number | string | null | undefined): string {
  const n = typeof value === "string" ? Number(value) : (value ?? 0);
  return `${kzFormatter.format(Number.isFinite(n) ? n : 0)} Kz`;
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/** Normaliza para o formato aceite pelo WhatsApp (código de Angola 244 por omissão). */
export function normalizeWhatsapp(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("244")) return digits;
  if (digits.startsWith("0")) return `244${digits.slice(1)}`;
  if (digits.length === 9) return `244${digits}`;
  return digits;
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
    "Enviado por VendaZap Angola",
  ]
    .filter(Boolean)
    .join("\n");
}
