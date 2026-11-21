import { MessageCircle } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import {
  Badges,
  CartButton,
  CategoryChips,
  LoadMore,
  MobileCartBar,
  Price,
  SearchField,
  Section,
  SfButton,
  StoreFooter,
  StoreLogo,
  WhatsAppFab,
  gridCols,
} from "../parts";
import type { StoreProduct, StorefrontCtx } from "../types";
import { isSafeUrl } from "../parts";

function WaCard({ p, ctx }: { p: StoreProduct; ctx: StorefrontCtx }) {
  return (
    <article
      className="flex min-w-0 flex-col overflow-hidden rounded-lg border bg-sf-surface shadow-sm"
      style={{ borderColor: "color-mix(in oklab, var(--sf-text) 12%, transparent)" }}
    >
      <button onClick={() => ctx.openProduct(p)} className="relative" aria-label={`Ver ${p.name}`}>
        <ProductImage path={p.image_url} alt={p.name} width={480} className="aspect-square w-full bg-card p-2" />
        <Badges p={p} ctx={ctx} />
      </button>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-sm font-bold" style={{ fontFamily: "var(--sf-heading)" }}>
          {p.name}
        </h3>
        <Price p={p} ctx={ctx} className="text-base" />
        {ctx.theme.products.showStock && (
          <p className="text-[11px] opacity-60">{p.stock > 0 ? `${p.stock} disponíveis` : "Esgotado"}</p>
        )}
        <div className="mt-auto grid gap-1.5 pt-2">
          <button
            disabled={p.stock <= 0}
            onClick={() => ctx.orderOnWhatsapp(p)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-whatsapp px-3 text-sm font-bold text-sf-inverse hover:brightness-105"
          >
            <MessageCircle className="size-4" aria-hidden /> {ctx.theme.whatsapp.buttonText || "Pedir pelo WhatsApp"}
          </button>
          <button
            onClick={() => ctx.addToCart(p)}
            disabled={p.stock <= 0}
            className="min-h-9 rounded-lg border px-3 text-xs font-semibold disabled:opacity-50"
            style={{ borderColor: "color-mix(in oklab, var(--sf-text) 20%, transparent)" }}
          >
            Adicionar ao carrinho
          </button>
          <button onClick={() => ctx.openProduct(p)} className="min-h-11 text-xs font-semibold underline">Ver descrição completa</button>
        </div>
      </div>
    </article>
  );
}

export default function WhatsappShop({ ctx }: { ctx: StorefrontCtx }) {
  const { store, theme } = ctx;
  const bannerLink = isSafeUrl(theme.banner.ctaLink) ? theme.banner.ctaLink : ctx.whatsappLink;
  const destaque = ctx.promos[0];

  return (
    <div className="pb-24 sm:pb-0">
      <header className="sticky top-0 z-30 border-b bg-sf-surface/95 backdrop-blur" style={{ borderColor: "color-mix(in oklab, var(--sf-text) 12%, transparent)" }}>
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <StoreLogo ctx={ctx} />
            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold sm:text-lg" style={{ fontFamily: "var(--sf-heading)" }}>
                {store.name}
              </h1>
              <p className="truncate text-[11px] opacity-60">{theme.slogan || store.slogan || "Pedidos pelo WhatsApp"}</p>
            </div>
          </div>
          <CartButton ctx={ctx} />
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-3">
          <SearchField ctx={ctx} placeholder="Buscar produto…" />
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-2">
          <CategoryChips ctx={ctx} />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5">
        <div
          className="grid gap-4 rounded-lg p-5 text-sf-inverse sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-7"
          style={{ backgroundColor: "var(--sf-primary)" }}
        >
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold leading-tight sm:text-3xl" style={{ fontFamily: "var(--sf-heading)" }}>
              {theme.banner.title || "Escolha, toque e o pedido vai para o WhatsApp"}
            </h2>
            <p className="mt-2 text-sm opacity-90">
              {theme.banner.subtitle || "Sem cadastro, sem complicação. Em três toques o pedido está feito."}
            </p>
          </div>
          <a href={bannerLink} target="_blank" rel="noreferrer" className="shrink-0">
            <SfButton className="min-h-12 w-full bg-whatsapp px-6 sm:w-auto">
              <MessageCircle className="size-5" aria-hidden /> {theme.banner.ctaText || "Falar agora"}
            </SfButton>
          </a>
        </div>

        {destaque && !ctx.search && (
          <Section title="Oferta em destaque">
            <div
              className="grid gap-4 overflow-hidden rounded-lg border bg-sf-surface sm:grid-cols-2"
              style={{ borderColor: "color-mix(in oklab, var(--sf-text) 12%, transparent)" }}
            >
              <ProductImage path={destaque.image_url} alt={destaque.name} className="aspect-[4/3] w-full" />
              <div className="flex flex-col justify-center gap-2 p-5">
                <h3 className="text-lg font-extrabold" style={{ fontFamily: "var(--sf-heading)" }}>
                  {destaque.name}
                </h3>
                {destaque.description && <p className="line-clamp-3 text-sm opacity-70">{destaque.description}</p>}
                <Price p={destaque} ctx={ctx} className="text-xl" />
                <button
                  disabled={destaque.stock <= 0}
                  onClick={() => ctx.orderOnWhatsapp(destaque)}
                  className="mt-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-whatsapp px-5 text-sm font-bold text-sf-inverse"
                >
                  <MessageCircle className="size-5" aria-hidden /> {theme.whatsapp.buttonText || "Pedir pelo WhatsApp"}
                </button>
              </div>
            </div>
          </Section>
        )}

        {ctx.bestSellers.length > 0 && !ctx.search && !ctx.category && (
          <Section title="Seleção da loja">
            <div className={`grid gap-3 sm:gap-4 ${gridCols(3)}`}>
              {ctx.bestSellers.slice(0, 3).map((p) => (
                <WaCard key={p.id} p={p} ctx={ctx} />
              ))}
            </div>
          </Section>
        )}

        <Section title={ctx.category ?? "Todos os produtos"} subtitle={`${ctx.catalog.length} produtos`}>
          {ctx.visible.length ? (
            <div className={`grid gap-3 sm:gap-4 ${gridCols(theme.products.perRow)}`}>
              {ctx.visible.map((p) => (
                <WaCard key={p.id} p={p} ctx={ctx} />
              ))}
            </div>
          ) : (
            <p className="py-12 text-center text-sm opacity-65">Nenhum produto encontrado.</p>
          )}
          <LoadMore ctx={ctx} />
        </Section>
      </main>

      <StoreFooter ctx={ctx} />
      <MobileCartBar ctx={ctx} />
      <WhatsAppFab ctx={ctx} />
    </div>
  );
}
