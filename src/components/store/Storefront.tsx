import { useMemo, useState } from "react";
import { CreditCard, ExternalLink, Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { ProductImage } from "@/components/ProductImage";
import {
  buildOrderMessage,
  cartTotal,
  effectivePrice,
  formatKz,
  waLink,
  type CartLine,
} from "@/lib/vendazap";
import { themeStyle, type StoreTheme } from "@/lib/storeTheme";
import { getTemplate } from "./registry";
import { isSafeUrl, Price, SfButton, youtubeId } from "./parts";
import type { SortKey, StoreInfo, StoreProduct, StorefrontCtx } from "./types";
import { storefrontFeatures, type PlanCode } from "@/lib/plans";

const PAGE = 24;

export function Storefront({
  store,
  products,
  theme,
  templateId,
  preview = false,
  plan = "gratis",
}: {
  store: StoreInfo;
  products: StoreProduct[];
  theme: StoreTheme;
  templateId: string;
  preview?: boolean;
  plan?: PlanCode;
}) {
  const features = storefrontFeatures(plan);
  const [cart, setCart] = useState<Record<string, CartLine>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [detail, setDetail] = useState<StoreProduct | null>(null);
  const [buyer, setBuyer] = useState({ name: "", phone: "", address: "", notes: "" });
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>(theme.products.order);
  const [limit, setLimit] = useState(PAGE);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.category && set.add(p.category.trim()));
    const all = [...set].sort((a, b) => a.localeCompare(b, "pt"));
    const featured = theme.categories.featured.filter((c) => all.includes(c));
    return [...featured, ...all.filter((c) => !featured.includes(c))];
  }, [products, theme.categories.featured]);

  const catalog = useMemo(() => {
    const term = search.trim().toLowerCase();
    let list = products;
    if (term) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          (p.description ?? "").toLowerCase().includes(term) ||
          (p.category ?? "").toLowerCase().includes(term),
      );
    }
    if (category) list = list.filter((p) => (p.category ?? "").trim() === category);
    const out = [...list];
    if (sort === "nome") out.sort((a, b) => a.name.localeCompare(b.name, "pt"));
    if (sort === "preco-asc") out.sort((a, b) => effectivePrice(a) - effectivePrice(b));
    if (sort === "preco-desc") out.sort((a, b) => effectivePrice(b) - effectivePrice(a));
    return out;
  }, [products, search, category, sort]);

  const lines = useMemo(() => Object.values(cart), [cart]);
  const total = cartTotal(lines);
  const itemCount = lines.reduce((s, l) => s + l.quantity, 0);

  const whatsappNumber = theme.whatsapp.number.trim() || store.whatsapp;
  const whatsappLink = waLink(
    whatsappNumber,
    theme.whatsapp.message.trim() || `Olá ${store.name}! Vi a sua loja e gostaria de fazer um pedido.`,
  );

  function addToCart(p: StoreProduct) {
    setCart((prev) => {
      const qty = (prev[p.id]?.quantity ?? 0) + 1;
      if (qty > p.stock) {
        toast.error("Sem mais estoque deste produto.");
        return prev;
      }
      return {
        ...prev,
        [p.id]: { productId: p.id, name: p.name, unitPrice: effectivePrice(p), quantity: qty },
      };
    });
    toast.success(`${p.name} no carrinho.`);
  }

  function setQty(p: StoreProduct, qty: number) {
    setCart((prev) => {
      if (qty <= 0) {
        const next = { ...prev };
        delete next[p.id];
        return next;
      }
      if (qty > p.stock) return prev;
      const line = prev[p.id];
      if (!line) return prev;
      return { ...prev, [p.id]: { ...line, quantity: qty } };
    });
  }

  function orderOnWhatsapp(p: StoreProduct) {
    const price = effectivePrice(p);
    const msg = [
      `*${store.name}*`,
      "",
      `Produto: ${p.name}`,
      `Quantidade: 1`,
      `Preço: ${formatKz(price)}`,
      `Total: ${formatKz(price)}`,
      "",
      "Gostaria de comprar este produto.",
    ].join("\n");
    window.open(waLink(whatsappNumber, msg), "_blank");
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!lines.length || sending) return;
    if (preview) {
      toast.info("Pré-visualização: o pedido não é enviado.");
      return;
    }
    setSending(true);
    const whatsappWindow = window.open("about:blank", "_blank");
    if (whatsappWindow) whatsappWindow.opener = null;
    try {
      const { data, error: orderErr } = await supabase.rpc("create_public_order", {
        _slug: store.slug,
        _customer_name: buyer.name.trim(),
        _customer_phone: buyer.phone.trim(),
        _address: buyer.address.trim() || null,
        _notes: buyer.notes.trim() || null,
        _items: lines.map((line) => ({ productId: line.productId, quantity: line.quantity })),
      });
      if (orderErr) throw orderErr;
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("O pedido não retornou confirmação.");
      const order = data as unknown as { order_number: number; items: { name: string; unitPrice: number; quantity: number }[] };
      if (!Array.isArray(order.items)) throw new Error("Os itens do pedido não foram confirmados.");
      const officialLines: CartLine[] = order.items.map((item, index) => ({
        productId: `confirmed-${index}`,
        name: item.name,
        unitPrice: Number(item.unitPrice),
        quantity: item.quantity,
      }));

      const msg = buildOrderMessage({
        storeName: store.name,
        orderNumber: order.order_number,
        customerName: buyer.name,
        customerPhone: buyer.phone,
        address: buyer.address,
        notes: buyer.notes,
        lines: officialLines,
      });
      const destination = waLink(whatsappNumber, msg);
      if (whatsappWindow) whatsappWindow.location.replace(destination);
      else window.location.assign(destination);
      toast.success(`Pedido #${order.order_number} enviado para a loja!`);
      setCart({});
      setCartOpen(false);
      setBuyer({ name: "", phone: "", address: "", notes: "" });
    } catch (err) {
      whatsappWindow?.close();
      toast.error(err instanceof Error ? err.message : "Falha ao enviar o pedido");
    } finally {
      setSending(false);
    }
  }

  const promos = useMemo(
    () => products.filter((p) => effectivePrice(p) < Number(p.price_kz)).slice(0, 8),
    [products],
  );
  const bestSellers = useMemo(() => [...products].sort((a, b) => b.stock - a.stock).slice(0, 8), [products]);
  const recent = useMemo(() => products.slice(0, 8), [products]);

  const ctx: StorefrontCtx = {
    store,
    theme,
    preview,
    products,
    catalog,
    visible: catalog.slice(0, limit),
    hasMore: catalog.length > limit,
    showMore: () => setLimit((v) => v + PAGE),
    categories,
    category,
    setCategory: (c) => {
      setCategory(c);
      setLimit(PAGE);
    },
    search,
    setSearch: (s) => {
      setSearch(s);
      setLimit(PAGE);
    },
    sort,
    setSort,
    promos,
    bestSellers,
    recent,
    itemCount,
    total,
    quantityOf: (id) => cart[id]?.quantity ?? 0,
    addToCart,
    setQty,
    openCart: () => setCartOpen(true),
    openProduct: (p) => setDetail(p),
    orderOnWhatsapp,
    whatsappLink,
  };

  const Template = getTemplate(templateId).Component;
  const videoId = features.video || preview ? youtubeId(detail?.youtube_url ?? null) : null;

  return (
    <div id="inicio" style={themeStyle(theme)} className="sf-store min-h-screen pb-32 sm:pb-0" data-template={templateId}>
      <Template ctx={ctx} />

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent style={themeStyle(theme)} className="max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-4xl overflow-y-auto p-4 sm:p-6" aria-describedby="product-detail-description">
          {detail && (
            <>
              <div className="grid min-w-0 gap-5 md:grid-cols-2 md:items-start">
              <div className="grid min-w-0 gap-3">
              <ProductImage
                path={detail.image_url}
                alt={detail.name}
                width={900}
                className="aspect-square w-full rounded-lg border border-border bg-card p-3 object-contain"
              />
              {videoId && (
                <div className="aspect-video w-full overflow-hidden rounded-lg bg-ink">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${videoId}`}
                    title={`Vídeo de ${detail.name}`}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="size-full border-0"
                  />
                </div>
              )}
              </div>
              <div className="grid min-w-0 gap-4">
              <DialogHeader>
                {detail.category && <p className="text-xs font-semibold uppercase text-muted-foreground">{detail.category}</p>}
                <DialogTitle className="break-words pr-6 text-left text-xl leading-snug">{detail.name}</DialogTitle>
                <DialogDescription id="product-detail-description">Detalhes do produto e opções de compra</DialogDescription>
              </DialogHeader>
              {detail.description && (
                <div>
                  <h3 className="mb-1 text-sm font-semibold">Descrição</h3>
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
                    {detail.description}
                  </p>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Price p={detail} ctx={ctx} className="text-lg" />
                <span className="text-xs text-muted-foreground">
                  {detail.stock > 0 ? `${detail.stock} em estoque` : "Esgotado"}
                </span>
              </div>
              {(features.checkout || preview) && detail.stock > 0 && isSafeUrl(detail.checkout_url) && (
                <Button asChild variant="hero" className="min-h-12 w-full">
                  <a href={detail.checkout_url ?? undefined} target="_blank" rel="noopener noreferrer nofollow">
                    <CreditCard className="size-4" aria-hidden /> Comprar agora
                  </a>
                </Button>
              )}
              {isSafeUrl(detail.external_link) && (
                <Button asChild variant="outline" className="min-h-12 w-full">
                  <a href={detail.external_link ?? undefined} target="_blank" rel="noopener noreferrer nofollow">
                    <ExternalLink className="size-4" aria-hidden /> Visitar o site do produto
                  </a>
                </Button>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                <SfButton
                  className="min-h-11"
                  disabled={detail.stock <= 0}
                  onClick={() => {
                    addToCart(detail);
                    setDetail(null);
                  }}
                >
                  <Plus className="size-4" aria-hidden /> Adicionar ao carrinho
                </SfButton>
                <Button variant="whatsapp" className="min-h-11 whitespace-normal" disabled={detail.stock <= 0} onClick={() => orderOnWhatsapp(detail)}>
                  {theme.whatsapp.buttonText || "Pedir pelo WhatsApp"}
                </Button>
              </div>
              </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {!features.removeBranding && !preview && <div className="bg-background px-4 py-3 text-center text-xs text-muted-foreground">Loja criada com VendaZap Brasil</div>}
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent className="flex w-full flex-col sm:max-w-md">
          <SheetHeader>
            <SheetTitle>O seu pedido</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 py-4">
            {lines.length ? (
              <ul className="grid gap-3">
                {lines.map((l) => {
                  const p = products.find((x) => x.id === l.productId);
                  return (
                    <li key={l.productId} className="flex items-center gap-2 rounded-lg border border-border p-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{l.name}</p>
                        <p className="text-xs text-muted-foreground">{formatKz(l.unitPrice)}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button size="icon" variant="outline" aria-label="Menos um" onClick={() => p && setQty(p, l.quantity - 1)}>
                          <Minus />
                        </Button>
                        <span className="w-7 text-center text-sm font-semibold">{l.quantity}</span>
                        <Button size="icon" variant="outline" aria-label="Mais um" onClick={() => p && setQty(p, l.quantity + 1)}>
                          <Plus />
                        </Button>
                        <Button size="icon" variant="ghost" aria-label="Remover" onClick={() => p && setQty(p, 0)}>
                          <Trash2 className="text-destructive" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">O carrinho está vazio.</p>
            )}
          </div>

          {lines.length > 0 && (
            <form onSubmit={handleCheckout} className="grid gap-3 border-t border-border p-4">
              <p className="flex justify-between text-sm font-bold">
                Total <span className="text-primary">{formatKz(total)}</span>
              </p>
              <div className="grid gap-1.5">
                <Label htmlFor="c-nome">O seu nome</Label>
                <Input id="c-nome" required value={buyer.name} onChange={(e) => setBuyer({ ...buyer, name: e.target.value })} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="c-tel">O seu telefone</Label>
                <Input
                  id="c-tel"
                  required
                  inputMode="tel"
                  placeholder="Ex.: (11) 98765-4321"
                  value={buyer.phone}
                  onChange={(e) => setBuyer({ ...buyer, phone: e.target.value })}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="c-end">Endereço de entrega</Label>
                <Input
                  id="c-end"
                  placeholder="Bairro, rua, ponto de referência"
                  value={buyer.address}
                  onChange={(e) => setBuyer({ ...buyer, address: e.target.value })}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="c-nota">Nota (opcional)</Label>
                <Textarea id="c-nota" rows={2} value={buyer.notes} onChange={(e) => setBuyer({ ...buyer, notes: e.target.value })} />
              </div>
              <Button type="submit" variant="whatsapp" size="lg" disabled={sending} aria-busy={sending}>
                {sending ? "enviando…" : theme.whatsapp.buttonText || "Enviar pedido pelo WhatsApp"}
              </Button>
            </form>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
