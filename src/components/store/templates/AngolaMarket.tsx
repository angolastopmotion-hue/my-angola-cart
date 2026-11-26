import { ShoppingBag } from "lucide-react";
import {
  CartButton,
  CategoryChips,
  LoadMore,
  ProductGrid,
  SearchField,
  Section,
  SfButton,
  SortSelect,
  StoreFooter,
  StoreLogo,
  MobileCartBar,
  WhatsAppFab,
} from "../parts";
import type { StorefrontCtx } from "../types";
import { isSafeUrl } from "../parts";

export default function AngolaMarket({ ctx }: { ctx: StorefrontCtx }) {
  const { store, theme } = ctx;
  const bannerLink = isSafeUrl(theme.banner.ctaLink) ? theme.banner.ctaLink : ctx.whatsappLink;
  return (
    <div className="pb-24 sm:pb-0">
      <header className="sticky top-0 z-30 border-b bg-sf-surface/95 backdrop-blur" style={{ borderColor: "color-mix(in oklab, var(--sf-text) 12%, transparent)" }}>
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <StoreLogo ctx={ctx} />
            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold sm:text-lg" style={{ fontFamily: "var(--sf-heading)" }}>
                {store.name}
              </h1>
              <p className="truncate text-[11px] opacity-60">{theme.slogan || store.slogan || store.description}</p>
            </div>
          </div>
          <CartButton ctx={ctx} />
        </div>
        <div className="mx-auto flex max-w-6xl gap-2 px-4 pb-3">
          <SearchField ctx={ctx} />
          <SortSelect ctx={ctx} className="hidden sm:block" />
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-2">
          <CategoryChips ctx={ctx} />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5">
        <div
          className="relative overflow-hidden rounded-lg px-5 py-8 text-sf-inverse sm:px-10 sm:py-12"
          style={{
            backgroundColor: "var(--sf-primary)",
            backgroundImage: theme.banner.imageUrl ? `linear-gradient(90deg, rgba(0,0,0,.65), rgba(0,0,0,.15)), url(${theme.banner.imageUrl})` : undefined,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <p className="text-xs font-semibold uppercase tracking-widest opacity-85">Loja online</p>
          <h2 className="mt-2 max-w-xl text-2xl font-extrabold leading-tight sm:text-4xl" style={{ fontFamily: "var(--sf-heading)" }}>
            {theme.banner.title || `Tudo o que precisa na ${store.name}`}
          </h2>
          <p className="mt-2 max-w-lg text-sm opacity-90">
            {theme.banner.subtitle || "Escolha os produtos, envie o pedido e receba pelo WhatsApp."}
          </p>
          <a href={bannerLink} target="_blank" rel="noreferrer" className="mt-5 inline-block">
            <SfButton className="min-h-11" style={{ backgroundColor: "var(--sf-secondary)", color: "var(--ink)" }}>
              <ShoppingBag className="size-4" aria-hidden /> {theme.banner.ctaText || "Ver produtos"}
            </SfButton>
          </a>
        </div>

        <div className={theme.categories.show && ctx.categories.length > 0 ? "mt-6 lg:grid lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-6" : "mt-6"}>
          {theme.categories.show && ctx.categories.length > 0 && (
            <aside className="hidden lg:block">
              <div className="sticky top-40 rounded-lg border p-3" style={{ borderColor: "color-mix(in oklab, var(--sf-text) 12%, transparent)" }}>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide opacity-60">Categorias</p>
                <ul className="grid gap-1">
                  <li>
                    <button onClick={() => ctx.setCategory(null)} className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-sf-line">
                      Todos os produtos
                    </button>
                  </li>
                  {ctx.categories.map((c) => (
                    <li key={c}>
                      <button
                        onClick={() => ctx.setCategory(c)}
                        className="w-full truncate rounded-md px-2 py-1.5 text-left text-sm hover:bg-sf-line"
                        style={ctx.category === c ? { color: "var(--sf-primary)", fontWeight: 700 } : undefined}
                      >
                        {c}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}

          <div className="min-w-0">
            {ctx.bestSellers.length > 0 && !ctx.search && !ctx.category && (
              <Section title="Seleção da loja" subtitle="Explore a seleção disponível">
                <ProductGrid ctx={ctx} items={ctx.bestSellers.slice(0, 4)} perRow={4} />
              </Section>
            )}
            {ctx.promos.length > 0 && !ctx.search && !ctx.category && (
              <Section title="Ofertas" subtitle="Preços com desconto por tempo limitado">
                <ProductGrid ctx={ctx} items={ctx.promos.slice(0, 4)} perRow={4} />
              </Section>
            )}
            <Section title={ctx.category ?? "Todos os produtos"} subtitle={`${ctx.catalog.length} produtos`}>
              <ProductGrid ctx={ctx} items={ctx.visible} />
              <LoadMore ctx={ctx} />
            </Section>
          </div>
        </div>
      </main>

      <StoreFooter ctx={ctx} />
      <MobileCartBar ctx={ctx} />
      <WhatsAppFab ctx={ctx} />
    </div>
  );
}
