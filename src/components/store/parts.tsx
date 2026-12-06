import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Clock, CreditCard, Grid2X2, Heart, Home, MapPin, MessageCircle, Navigation, Plus, Search, Shirt, ShoppingBag, Smartphone, Sparkles, Tag, Utensils } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import { effectivePrice, formatKz } from "@/lib/vendazap";
import {
  DAY_NAMES,
  brasiliaNow,
  directionsUrl,
  fullAddress,
  hasHours,
  hasLocationInfo,
  mapEmbedUrl,
  normalizeHours,
  openState,
  type StoreLocation,
} from "@/lib/storeLocation";
import { cn } from "@/lib/utils";
import type { StoreProduct, StorefrontCtx } from "./types";
import { Button } from "@/components/ui/button";


export function gridCols(perRow: number): string {
  if (perRow <= 2) return "grid-cols-2";
  if (perRow === 3) return "grid-cols-2 sm:grid-cols-3";
  if (perRow === 4) return "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";
  return "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";
}

export function discountPct(p: StoreProduct): number {
  const base = Number(p.price_kz);
  const price = effectivePrice(p);
  if (!base || price >= base) return 0;
  return Math.round(((base - price) / base) * 100);
}

/** Aceita qualquer plataforma, mas só http(s) — evita links perigosos (javascript:, data:). */
export function isSafeUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function youtubeId(url: string | null): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m?.[1] ?? null;
}

/** Botão principal da loja (usa a cor de botão do tema). */
export function SfButton({
  children,
  className,
  style,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button
      {...rest}
      variant="storefront"
      style={style}
      className={cn(
        "min-h-11 whitespace-normal px-4 text-sm font-semibold",
        className,
      )}
    >
      {children}
    </Button>
  );
}

export function Price({ p, ctx, className }: { p: StoreProduct; ctx: StorefrontCtx; className?: string }) {
  const price = effectivePrice(p);
  const old = Number(p.price_kz);
  return (
    <span className={cn("flex flex-wrap items-baseline gap-1.5", className)}>
      <span className="font-bold" style={{ color: "var(--sf-price)" }}>
        {formatKz(price)}
      </span>
      {ctx.theme.products.showOldPrice && price < old && (
        <span className="text-xs line-through opacity-55">{formatKz(old)}</span>
      )}
    </span>
  );
}

export function Badges({ p, ctx }: { p: StoreProduct; ctx: StorefrontCtx }) {
  if (!ctx.theme.products.showBadges) return null;
  const pct = discountPct(p);
  return (
    <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
      {ctx.theme.products.showDiscount && pct > 0 && (
        <span className="rounded-full bg-destructive px-2 py-0.5 text-[10px] font-bold text-primary-foreground">-{pct}%</span>
      )}
      {p.stock <= 0 && (
        <span className="rounded-full bg-ink/80 px-2 py-0.5 text-[10px] font-bold text-primary-foreground">Esgotado</span>
      )}
    </div>
  );
}

type CardVariant = "grid" | "minimal" | "dark" | "promo" | "compact" | "wide";

export function ProductCard({
  p,
  ctx,
  variant = "grid",
  aspect = "aspect-square",
}: {
  p: StoreProduct;
  ctx: StorefrontCtx;
  variant?: CardVariant | undefined;
  aspect?: string | undefined;
}) {
  const shell: Record<CardVariant, string> = {
      grid: "rounded-lg border bg-sf-surface shadow-sm hover:shadow-md",
    minimal: "rounded-none border-0 bg-transparent",
    dark: "rounded-lg border border-sf-line bg-sf-surface hover:shadow-md",
    promo: "rounded-lg border-2 bg-sf-surface shadow-sm",
    compact: "rounded-lg border bg-sf-surface",
    wide: "rounded-lg border bg-sf-surface shadow-sm",
  };
  const border =
    variant === "promo"
      ? { borderColor: "var(--sf-secondary)" }
      : variant === "dark"
        ? undefined
        : { borderColor: "color-mix(in oklab, var(--sf-text) 12%, transparent)" };

  return (
    <article
      className={cn("sf-product group flex min-w-0 flex-col overflow-hidden transition-all", shell[variant])}
      style={border}
    >
      <button
        type="button"
        onClick={() => ctx.openProduct(p)}
        className={cn("relative block w-full overflow-hidden", variant === "minimal" ? "rounded-xl" : "")}
        aria-label={`Ver detalhes de ${p.name}`}
      >
        <ProductImage
          path={p.image_url}
          alt={p.name}
          width={480}
          className={cn("sf-product-cover w-full p-2 transition-transform duration-300 motion-safe:group-hover:scale-[1.02]", aspect)}
        />
        <Badges p={p} ctx={ctx} />
      </button>
      <div className={cn("flex flex-1 flex-col gap-1", variant === "compact" ? "p-2" : "p-3")}>
        <h3
          className="line-clamp-2 min-h-[2.5rem] break-words text-sm font-semibold leading-snug [overflow-wrap:anywhere]"
          style={{ fontFamily: "var(--sf-heading)" }}
        >
          {p.name}
        </h3>
        {variant !== "compact" && p.description && (
          <p className="line-clamp-2 break-words text-xs leading-relaxed opacity-65 [overflow-wrap:anywhere]">{p.description}</p>
        )}
        <Price p={p} ctx={ctx} className="mt-1 text-sm" />
        {ctx.theme.products.showStock && (
          <p className="text-[11px] opacity-60">{p.stock > 0 ? `${p.stock} em estoque` : "Esgotado"}</p>
        )}
        <div className="mt-auto grid gap-1.5 pt-2">
          <SfButton
            className="min-h-10 w-full px-2 text-xs"
            disabled={p.stock <= 0}
            onClick={() => ctx.addToCart(p)}
          >
            <ShoppingBag className="size-4" aria-hidden /> Comprar
          </SfButton>
          {p.stock > 0 && isSafeUrl(p.checkout_url) && (
            <a
              href={p.checkout_url ?? undefined}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold"
              style={{
                borderColor: "color-mix(in oklab, var(--sf-text) 22%, transparent)",
                color: "var(--sf-price)",
              }}
            >
              <CreditCard className="size-4" aria-hidden /> Comprar agora
            </a>
          )}
          <button
            type="button"
            onClick={() => ctx.openProduct(p)}
            className="min-h-11 w-full rounded-md border border-sf-line text-xs font-semibold opacity-80 hover:opacity-100"
          >
            Ver descrição completa
          </button>
        </div>
      </div>
    </article>
  );
}

export function SearchField({
  ctx,
  className,
  placeholder = "Procurar produto…",
}: {
  ctx: StorefrontCtx;
  className?: string | undefined;
  placeholder?: string | undefined;
}) {
  return (
    <div className={cn("relative min-w-0 flex-1", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 opacity-50" aria-hidden />
      <input
        value={ctx.search}
        onChange={(e) => ctx.setSearch(e.target.value)}
        placeholder={placeholder}
        aria-label="Procurar produto"
        className="h-11 w-full rounded-lg border bg-sf-surface pl-9 pr-3 text-sm text-sf-text outline-none focus:ring-2"
        style={{
          borderColor: "color-mix(in oklab, var(--sf-text) 16%, transparent)",
        }}
      />
    </div>
  );
}

export function SortSelect({ ctx, className }: { ctx: StorefrontCtx; className?: string }) {
  return (
    <select
      aria-label="Ordenar produtos"
      value={ctx.sort}
      onChange={(e) => ctx.setSort(e.target.value as typeof ctx.sort)}
      className={cn("h-11 shrink-0 rounded-lg border bg-sf-surface px-2 text-sm text-sf-text", className)}
      style={{ borderColor: "color-mix(in oklab, var(--sf-text) 16%, transparent)" }}
    >
      <option value="recentes">Mais recentes</option>
      <option value="nome">Nome (A–Z)</option>
      <option value="preco-asc">Preço: menor</option>
      <option value="preco-desc">Preço: maior</option>
    </select>
  );
}

export function CategoryChips({ ctx, className }: { ctx: StorefrontCtx; className?: string }) {
  if (!ctx.theme.categories.show || ctx.categories.length === 0) return null;
  const iconForCategory = (category: string) => {
    const value = category.toLocaleLowerCase("pt-BR");
    if (/roupa|moda|vest|camisa|calça|feminino|masculino/.test(value)) return Shirt;
    if (/celular|comput|eletr|tech|fone/.test(value)) return Smartphone;
    if (/comida|pizza|restaur|bebida|alimento|delivery/.test(value)) return Utensils;
    if (/beleza|cosm|perfume|maqui/.test(value)) return Sparkles;
    if (/acess|bolsa|calçado|sapato|tênis/.test(value)) return ShoppingBag;
    return Tag;
  };
  return (
    <div
      id="loja-categorias"
      className={cn("-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", className)}
      role="tablist"
      aria-label="Categorias"
    >
      <Button
        type="button"
      variant="outline"
        role="tab"
        aria-selected={ctx.category === null}
        onClick={() => ctx.setCategory(null)}
      className={cn("flex h-[76px] min-w-[84px] shrink-0 flex-col gap-1 whitespace-normal rounded-lg px-2 py-2 text-xs", ctx.category === null && "text-primary-foreground")}
        style={{
          backgroundColor: ctx.category === null ? "var(--sf-primary)" : "transparent",
          borderColor: "color-mix(in oklab, var(--sf-text) 18%, transparent)",
        }}
      >
        <Grid2X2 className="size-6" aria-hidden />
        <span className="line-clamp-2">Tudo</span>
      </Button>
      {ctx.categories.map((c) => (
        <Button
          key={c}
          type="button"
          variant="outline"
          role="tab"
          aria-selected={ctx.category === c}
          onClick={() => ctx.setCategory(c)}
          className={cn("flex h-[76px] min-w-[84px] shrink-0 flex-col gap-1 whitespace-normal rounded-lg px-2 py-2 text-xs", ctx.category === c && "text-primary-foreground")}
          style={{
            backgroundColor: ctx.category === c ? "var(--sf-primary)" : "transparent",
            borderColor: "color-mix(in oklab, var(--sf-text) 18%, transparent)",
          }}
        >
          {(() => {
            const Icon = iconForCategory(c);
            return <Icon className="size-6" aria-hidden />;
          })()}
          <span className="line-clamp-2">{c}</span>
        </Button>
      ))}
    </div>
  );
}

export function Section({
  title,
  subtitle,
  children,
  className,
  id,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string | undefined;
  id?: string | undefined;
}) {
  return (
    <section id={id} className={cn("mt-8 sm:mt-10", className)}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-extrabold sm:text-xl" style={{ fontFamily: "var(--sf-heading)" }}>
            {title}
          </h2>
          {subtitle && <p className="text-xs opacity-65 sm:text-sm">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function LoadMore({ ctx }: { ctx: StorefrontCtx }) {
  if (!ctx.hasMore) return null;
  return (
    <div className="mt-6 flex justify-center">
      <button
        type="button"
        onClick={ctx.showMore}
        className="min-h-11 rounded-lg border px-5 text-sm font-semibold"
        style={{ borderColor: "color-mix(in oklab, var(--sf-text) 25%, transparent)" }}
      >
        Ver mais produtos
      </button>
    </div>
  );
}

export function EmptyState({ ctx }: { ctx: StorefrontCtx }) {
  return (
    <div
      className="rounded-2xl border border-dashed p-10 text-center text-sm opacity-70"
      style={{ borderColor: "color-mix(in oklab, var(--sf-text) 22%, transparent)" }}
    >
      {ctx.products.length
        ? "Nenhum produto corresponde à procura."
        : "Esta loja ainda não tem produtos disponíveis."}
    </div>
  );
}

export function ProductGrid({
  ctx,
  items,
  variant,
  perRow,
  aspect,
}: {
  ctx: StorefrontCtx;
  items: StoreProduct[];
  variant?: CardVariant | undefined;
  perRow?: number | undefined;
  aspect?: string | undefined;
}) {
  if (!items.length) return <EmptyState ctx={ctx} />;
  return (
    <div className={cn("grid gap-3 sm:gap-4", gridCols(perRow ?? ctx.theme.products.perRow))}>
      {items.map((p) => (
        <ProductCard key={p.id} p={p} ctx={ctx} variant={variant} aspect={aspect} />
      ))}
    </div>
  );
}

export function WhatsAppFab({ ctx }: { ctx: StorefrontCtx }) {
  if (!ctx.theme.whatsapp.floating) return null;
  return (
    <a
      href={ctx.whatsappLink}
      target="_blank"
      rel="noreferrer"
      aria-label="Falar pelo WhatsApp"
      className="fixed bottom-6 right-4 z-40 hidden size-14 items-center justify-center rounded-full bg-whatsapp text-primary-foreground shadow-lg transition-transform hover:scale-105 sm:inline-flex"
    >
      <MessageCircle className="size-7" aria-hidden />
    </a>
  );
}

export function MobileCartBar({ ctx }: { ctx: StorefrontCtx }) {
  const goToCategories = () => {
    ctx.setCategory(null);
    const target = document.getElementById("loja-categorias") ?? document.querySelector('[aria-label="Categorias"]');
    if (target instanceof HTMLElement) target.scrollIntoView({ behavior: "smooth", block: "start" });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t bg-sf-surface/95 px-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2 shadow-lg backdrop-blur sm:hidden">
      <div className="mx-auto grid max-w-lg gap-1">
        {ctx.itemCount > 0 ? (
          <Button variant="whatsapp" className="h-11 w-full" onClick={ctx.openCart}>
            <ShoppingBag className="size-5" aria-hidden /> Finalizar pedido ({ctx.itemCount}) · {formatKz(ctx.total)}
          </Button>
        ) : (
          <Button asChild variant="whatsapp" className="h-11 w-full">
            <a href={ctx.whatsappLink} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-5" aria-hidden /> Fazer pedido pelo WhatsApp
            </a>
          </Button>
        )}
        <nav className="grid grid-cols-4" aria-label="Navegação da loja">
          <Button variant="ghost" className="h-12 flex-col gap-0.5 rounded-none px-1 text-[10px]" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <Home className="size-4" aria-hidden /> Início
          </Button>
          <Button variant="ghost" className="h-12 flex-col gap-0.5 rounded-none px-1 text-[10px]" onClick={goToCategories}>
            <Grid2X2 className="size-4" aria-hidden /> Categorias
          </Button>
          <Button variant="ghost" className="h-12 flex-col gap-0.5 rounded-none px-1 text-[10px]" onClick={ctx.openCart}>
            <ShoppingBag className="size-4" aria-hidden /> Pedidos
          </Button>
          <Button asChild variant="ghost" className="h-12 flex-col gap-0.5 rounded-none px-1 text-[10px]">
            <a href={ctx.whatsappLink} target="_blank" rel="noopener noreferrer">
              <Heart className="size-4" aria-hidden /> Contato
            </a>
          </Button>
        </nav>
      </div>
    </div>
  );
}

export function CartButton({
  ctx,
  className,
  style,
}: {
  ctx: StorefrontCtx;
  className?: string | undefined;
  style?: React.CSSProperties | undefined;
}) {
  return (
    <SfButton onClick={ctx.openCart} className={cn("shrink-0", className)} style={style} aria-label="Abrir carrinho">
      <ShoppingBag className="size-4" aria-hidden />
      <span className="hidden sm:inline">Carrinho</span>
      {ctx.itemCount > 0 ? <span>({ctx.itemCount})</span> : null}
    </SfButton>
  );
}

export function StoreLogo({ ctx, size = 40 }: { ctx: StorefrontCtx; size?: number }) {
  const logo = ctx.theme.logoUrl || ctx.store.logo_url;
  if (!logo) return null;
  return (
    <ProductImage
      path={logo}
      alt={`Logótipo de ${ctx.store.name}`}
      width={Math.max(96, size * 2)}
      priority
      className="shrink-0 rounded-lg !object-contain"
      style={{ height: size, width: size }}
    />
  );
}

/** Horário de funcionamento, endereço e mapa — para lojas físicas no Brasil. */
export function StoreLocationSection({ ctx, id = "localizacao" }: { ctx: StorefrontCtx; id?: string }) {
  const loc: StoreLocation = {
    address: ctx.store.address ?? null,
    city: ctx.store.city ?? null,
    province: ctx.store.province ?? null,
    map_url: ctx.store.map_url ?? null,
    latitude: ctx.store.latitude ?? null,
    longitude: ctx.store.longitude ?? null,
    opening_hours: ctx.store.opening_hours ?? [],
    location_note: ctx.store.location_note ?? null,
    show_location: ctx.store.show_location !== false,
  };
  if (!hasLocationInfo(loc)) return null;

  const hours = hasHours(loc.opening_hours) ? normalizeHours(loc.opening_hours) : null;
  const estado = hours ? openState(hours) : null;
  const mapa = mapEmbedUrl(loc);
  const direccoes = directionsUrl(loc);
  const endereco = fullAddress(loc);
  const diaHoje = brasiliaNow().getDay();
  const borda = "color-mix(in oklab, var(--sf-text) 14%, transparent)";

  return (
    <Section id={id} title="Visite a nossa loja" subtitle="Horário, localização e mapa">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid gap-4 rounded-2xl border p-4 sm:p-5" style={{ borderColor: borda }}>
          {(endereco || loc.location_note) && (
            <div className="flex gap-3">
              <MapPin className="mt-0.5 size-5 shrink-0" style={{ color: "var(--sf-primary)" }} aria-hidden />
              <div className="min-w-0">
                <p className="text-sm font-semibold">Endereço</p>
                <p className="text-sm opacity-75">{endereco}</p>
                {loc.location_note && <p className="mt-1 text-xs opacity-65">{loc.location_note}</p>}
              </div>
            </div>
          )}

          {hours && (
            <div className="flex gap-3">
              <Clock className="mt-0.5 size-5 shrink-0" style={{ color: "var(--sf-primary)" }} aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold">Horário</p>
                  {estado && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-bold text-primary-foreground"
                      style={{ backgroundColor: estado.open ? "#128c7e" : "#9ca3af" }}
                    >
                      {estado.open ? "Aberto agora" : "Fechado"} · {estado.label}
                    </span>
                  )}
                </div>
                <ul className="mt-2 grid gap-1">
                  {hours.map((h) => (
                    <li
                      key={h.day}
                      className={cn(
                        "flex items-center justify-between gap-3 text-sm",
                        h.day === diaHoje ? "font-bold" : "opacity-75",
                      )}
                    >
                      <span>{DAY_NAMES[h.day]}</span>
                      <span>{h.closed ? "Fechado" : `${h.open} – ${h.close}`}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            {direccoes && (
              <a
                href={direccoes}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold text-primary-foreground"
                style={{ backgroundColor: "var(--sf-button)" }}
              >
                <Navigation className="size-4" aria-hidden /> Ver rota no mapa
              </a>
            )}
            <a
              href={ctx.whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border text-sm font-semibold"
              style={{ borderColor: borda }}
            >
              <MessageCircle className="size-4" aria-hidden /> Falar com a loja
            </a>
          </div>
        </div>

        {mapa && (
          <div className="overflow-hidden rounded-2xl border" style={{ borderColor: borda }}>
            <iframe
              src={mapa}
              title={`Mapa de ${ctx.store.name}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-64 w-full border-0 sm:h-80 lg:h-full lg:min-h-[320px]"
            />
          </div>
        )}
      </div>
    </Section>
  );
}

export function StoreFooter({ ctx }: { ctx: StorefrontCtx }) {
  return (
    <>
      <div className="mx-auto max-w-6xl px-4">
        <StoreLocationSection ctx={ctx} />
      </div>
      <footer
        className="mt-12 border-t px-4 py-8 text-center text-xs opacity-70"
        style={{ borderColor: "color-mix(in oklab, var(--sf-text) 14%, transparent)" }}
      >
        <p className="font-semibold">{ctx.store.name}</p>
        {(ctx.theme.slogan || ctx.store.slogan) && <p className="mt-1">{ctx.theme.slogan || ctx.store.slogan}</p>}
        <p className="mt-3">
          Loja criada com{" "}
          <Link to="/" className="font-semibold underline">
            VendaZap Brasil
          </Link>
        </p>
      </footer>
    </>
  );
}

