import { Flame, Timer } from "lucide-react";
import {
  CartButton,
  CategoryChips,
  LoadMore,
  MobileCartBar,
  ProductGrid,
  SearchField,
  Section,
  SfButton,
  StoreFooter,
  StoreLogo,
  WhatsAppFab,
} from "../parts";
import type { StorefrontCtx } from "../types";
import { isSafeUrl } from "../parts";

export default function PromocaoExpress({ ctx }: { ctx: StorefrontCtx }) {
  const { store, theme } = ctx;
  const bannerLink = isSafeUrl(theme.banner.ctaLink) ? theme.banner.ctaLink : ctx.whatsappLink;
  return (
    <div className="pb-24 sm:pb-0">
      <div className="px-4 py-2 text-center text-xs font-bold text-sf-inverse" style={{ backgroundColor: "var(--sf-primary)" }}>
        <span className="inline-flex flex-wrap items-center justify-center gap-1.5">
          <Flame className="size-3.5" aria-hidden /> Promoções ativas hoje · pedidos pelo WhatsApp
        </span>
      </div>

      <header className="sticky top-0 z-30 border-b bg-sf-surface/95 backdrop-blur" style={{ borderColor: "color-mix(in oklab, var(--sf-text) 12%, transparent)" }}>
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <StoreLogo ctx={ctx} />
            <h1 className="truncate text-base font-extrabold sm:text-lg" style={{ fontFamily: "var(--sf-heading)" }}>
              {store.name}
            </h1>
          </div>
          <CartButton ctx={ctx} />
        </div>
        <div className="mx-auto flex max-w-6xl gap-2 px-4 pb-3">
          <SearchField ctx={ctx} placeholder="Buscar oferta…" />
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-2">
          <CategoryChips ctx={ctx} />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5">
        <div
          className="grid gap-4 overflow-hidden rounded-lg p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-8"
          style={{ backgroundColor: "var(--sf-secondary)" }}
        >
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-sf-line px-2.5 py-1 text-[11px] font-bold uppercase">
              <Timer className="size-3.5" aria-hidden /> Oferta limitada
            </p>
            <h2 className="mt-3 text-2xl font-black leading-tight sm:text-4xl" style={{ fontFamily: "var(--sf-heading)" }}>
              {theme.banner.title || "Descontos que não duram muito"}
            </h2>
            <p className="mt-2 text-sm opacity-80">
              {theme.banner.subtitle || "Aproveite os preços de hoje e feche o pedido pelo WhatsApp."}
            </p>
          </div>
          <a href={bannerLink} target="_blank" rel="noreferrer" className="shrink-0">
            <SfButton className="min-h-12 w-full px-6 sm:w-auto">{theme.banner.ctaText || "Falar agora"}</SfButton>
          </a>
        </div>

        {ctx.promos.length > 0 && (
          <Section title="Ofertas do dia" subtitle="Preço antigo riscado, preço novo em destaque">
            <ProductGrid ctx={ctx} items={ctx.promos} variant="promo" />
          </Section>
        )}

        {ctx.bestSellers.length > 0 && !ctx.search && (
          <Section title="Seleção da loja" subtitle="Produtos para conhecer">
            <ProductGrid ctx={ctx} items={ctx.bestSellers.slice(0, 4)} perRow={4} />
          </Section>
        )}

        <Section title={ctx.category ?? "Toda a loja"} subtitle={`${ctx.catalog.length} produtos`}>
          <ProductGrid ctx={ctx} items={ctx.visible} />
          <LoadMore ctx={ctx} />
        </Section>
      </main>

      <StoreFooter ctx={ctx} />
      <MobileCartBar ctx={ctx} />
      <WhatsAppFab ctx={ctx} />
    </div>
  );
}
