import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Minus, Plus, Search, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import {
  buildOrderMessage,
  cartTotal,
  effectivePrice,
  formatKz,
  waLink,
  type CartLine,
} from "@/lib/vendazap";
import { ProductImage } from "@/components/ProductImage";

export const Route = createFileRoute("/loja/$slug")({
  component: LojaPublica,
});

type StorePublic = {
  id: string;
  name: string;
  slug: string;
  whatsapp: string;
  description: string | null;
};

type ProductPublic = {
  id: string;
  name: string;
  description: string | null;
  price_kz: number;
  promo_price_kz: number | null;
  stock: number;
  image_url: string | null;
};

function LojaPublica() {
  const { slug } = Route.useParams();

  const { data: store, isLoading } = useQuery({
    queryKey: ["loja", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("id, name, slug, whatsapp, description")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      return data as StorePublic | null;
    },
  });

  const { data: produtos } = useQuery({
    queryKey: ["loja-produtos", store?.id],
    enabled: !!store,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, description, price_kz, promo_price_kz, stock, image_url")
        .eq("store_id", store!.id)
        .eq("is_active", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ProductPublic[];
    },
  });

  const [cart, setCart] = useState<Record<string, CartLine>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [buyer, setBuyer] = useState({ name: "", phone: "", address: "", notes: "" });
  const [sending, setSending] = useState(false);
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<"recentes" | "preco-asc" | "preco-desc" | "nome">("recentes");
  const [visiveis, setVisiveis] = useState(24);

  const catalogo = useMemo(() => {
    let lista = produtos ?? [];
    const termo = busca.trim().toLowerCase();
    if (termo) {
      lista = lista.filter(
        (p) =>
          p.name.toLowerCase().includes(termo) ||
          (p.description ?? "").toLowerCase().includes(termo),
      );
    }
    const ordenada = [...lista];
    if (ordem === "nome") ordenada.sort((a, b) => a.name.localeCompare(b.name, "pt"));
    if (ordem === "preco-asc") ordenada.sort((a, b) => effectivePrice(a) - effectivePrice(b));
    if (ordem === "preco-desc") ordenada.sort((a, b) => effectivePrice(b) - effectivePrice(a));
    return ordenada;
  }, [produtos, busca, ordem]);

  const lines = useMemo(() => Object.values(cart), [cart]);
  const total = cartTotal(lines);
  const itemCount = lines.reduce((s, l) => s + l.quantity, 0);

  function addToCart(p: ProductPublic) {
    setCart((prev) => {
      const existing = prev[p.id];
      const qty = (existing?.quantity ?? 0) + 1;
      if (qty > p.stock) {
        toast.error("Sem mais estoque deste produto.");
        return prev;
      }
      return {
        ...prev,
        [p.id]: {
          productId: p.id,
          name: p.name,
          unitPrice: effectivePrice(p),
          quantity: qty,
        },
      };
    });
    toast.success(`${p.name} no carrinho.`);
  }

  function setQty(p: ProductPublic, qty: number) {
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

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!store || !lines.length) return;
    setSending(true);
    try {
      const { data: order, error: orderErr } = await supabase
        .from("orders")
        .insert({
          store_id: store.id,
          customer_name: buyer.name.trim(),
          customer_phone: buyer.phone.trim(),
          address: buyer.address.trim() || null,
          notes: buyer.notes.trim() || null,
        })
        .select("id, order_number")
        .single();
      if (orderErr) throw orderErr;

      const { error: itemsErr } = await supabase.from("order_items").insert(
        lines.map((l) => ({
          order_id: order.id,
          product_id: l.productId,
          product_name: l.name,
          unit_price_kz: l.unitPrice,
          quantity: l.quantity,
        })),
      );
      if (itemsErr) throw itemsErr;

      const msg = buildOrderMessage({
        storeName: store.name,
        orderNumber: order.order_number,
        customerName: buyer.name,
        customerPhone: buyer.phone,
        address: buyer.address,
        notes: buyer.notes,
        lines,
      });
      window.open(waLink(store.whatsapp, msg), "_blank");
      toast.success(`Pedido #${order.order_number} enviado para a loja!`);
      setCart({});
      setCartOpen(false);
      setBuyer({ name: "", phone: "", address: "", notes: "" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao enviar o pedido");
    } finally {
      setSending(false);
    }
  }

  if (isLoading) {
    return <p className="py-24 text-center text-muted-foreground">A carregar a loja…</p>;
  }

  if (!store) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold">Loja não encontrada</h1>
        <p className="text-sm text-muted-foreground">
          Esta loja não existe ou está temporariamente inactiva.
        </p>
        <Button asChild variant="hero">
          <Link to="/">Criar a minha loja no VendaZap</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:py-4">
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-extrabold tracking-tight sm:text-xl">
              {store.name}
            </h1>
            {store.description && (
              <p className="mt-0.5 line-clamp-1 max-w-xl text-xs text-muted-foreground">
                {store.description}
              </p>
            )}
          </div>
          <Button variant="hero" className="shrink-0" onClick={() => setCartOpen(true)}>
            <ShoppingBag /> <span className="hidden sm:inline">Carrinho</span>
            {itemCount > 0 ? ` (${itemCount})` : ""}
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:py-8 sm:pb-8">
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              className="pl-9"
              placeholder="Procurar produto…"
              aria-label="Procurar produto"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setVisiveis(24);
              }}
            />
          </div>
          <select
            aria-label="Ordenar produtos"
            value={ordem}
            onChange={(e) => setOrdem(e.target.value as typeof ordem)}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value="recentes">Mais recentes</option>
            <option value="nome">Nome (A–Z)</option>
            <option value="preco-asc">Preço: menor primeiro</option>
            <option value="preco-desc">Preço: maior primeiro</option>
          </select>
        </div>

        {catalogo.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {catalogo.slice(0, visiveis).map((p) => {
              const price = effectivePrice(p);
              const onPromo = price < Number(p.price_kz);
              return (
                <div key={p.id} className="surface flex flex-col overflow-hidden">
                  <ProductImage path={p.image_url} alt={p.name} className="aspect-square w-full" />
                  <div className="flex flex-1 flex-col p-3">
                    <h3 className="text-sm font-semibold">{p.name}</h3>
                    {p.description && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{p.description}</p>
                    )}
                    <p className="mt-2 text-sm font-bold text-primary">
                      {formatKz(price)}
                      {onPromo && (
                        <span className="ml-1.5 text-xs font-normal text-muted-foreground line-through">
                          {formatKz(p.price_kz)}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {p.stock > 0 ? `${p.stock} em estoque` : "Esgotado"}
                    </p>
                    <Button
                      variant="hero"
                      size="sm"
                      className="mt-3"
                      disabled={p.stock <= 0}
                      onClick={() => addToCart(p)}
                    >
                      <Plus /> Adicionar
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="py-16 text-center text-sm text-muted-foreground">
            {produtos?.length
              ? "Nenhum produto corresponde à procura."
              : "Esta loja ainda não tem produtos disponíveis."}
          </p>
        )}

        {catalogo.length > visiveis && (
          <div className="mt-6 flex justify-center">
            <Button variant="outline" onClick={() => setVisiveis((v) => v + 24)}>
              Ver mais produtos ({catalogo.length - visiveis})
            </Button>
          </div>
        )}
      </main>

      {itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 p-3 backdrop-blur sm:hidden">
          <Button variant="hero" size="lg" className="w-full" onClick={() => setCartOpen(true)}>
            <ShoppingBag /> Ver pedido ({itemCount}) · {formatKz(total)}
          </Button>
        </div>
      )}


      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        Loja criada com{" "}
        <Link to="/" className="font-semibold text-primary">
          VendaZap Angola
        </Link>
      </footer>

      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent className="flex w-full flex-col sm:max-w-md">
          <SheetHeader>
            <SheetTitle>O seu pedido</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto py-4">
            {lines.length ? (
              <ul className="grid gap-3">
                {lines.map((l) => {
                  const p = produtos?.find((x) => x.id === l.productId);
                  return (
                    <li key={l.productId} className="flex items-center gap-3 rounded-lg border border-border p-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{l.name}</p>
                        <p className="text-xs text-muted-foreground">{formatKz(l.unitPrice)}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => p && setQty(p, l.quantity - 1)}
                        >
                          <Minus />
                        </Button>
                        <span className="w-7 text-center text-sm font-semibold">{l.quantity}</span>
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => p && setQty(p, l.quantity + 1)}
                        >
                          <Plus />
                        </Button>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => p && setQty(p, 0)}
                      >
                        <Trash2 className="text-destructive" />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                O carrinho está vazio.
              </p>
            )}
          </div>

          {lines.length > 0 && (
            <form onSubmit={handleCheckout} className="grid gap-3 border-t border-border pt-4">
              <p className="flex justify-between text-sm font-bold">
                Total <span className="text-primary">{formatKz(total)}</span>
              </p>
              <div className="grid gap-1.5">
                <Label htmlFor="c-nome">O seu nome</Label>
                <Input
                  id="c-nome"
                  required
                  value={buyer.name}
                  onChange={(e) => setBuyer({ ...buyer, name: e.target.value })}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="c-tel">O seu telefone</Label>
                <Input
                  id="c-tel"
                  required
                  placeholder="Ex.: 923 456 789"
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
                <Textarea
                  id="c-nota"
                  rows={2}
                  value={buyer.notes}
                  onChange={(e) => setBuyer({ ...buyer, notes: e.target.value })}
                />
              </div>
              <Button type="submit" variant="whatsapp" size="lg" disabled={sending}>
                {sending ? "A enviar…" : "Enviar pedido pelo WhatsApp"}
              </Button>
            </form>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
