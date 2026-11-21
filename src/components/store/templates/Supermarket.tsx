import { ShoppingCart } from "lucide-react";
import {
  CartButton,
  LoadMore,
  MobileCartBar,
  ProductGrid,
  SearchField,
  Section,
  SortSelect,
  StoreFooter,
  StoreLogo,
  WhatsAppFab,
} from "../parts";
import type { StorefrontCtx } from "../types";

export default function Supermarket({ ctx }: { ctx: StorefrontCtx }) {
  const { store, theme } = ctx;
  return (
    <div className="pb-24 sm:pb-0">
      <header className="sticky top-0 z-30 text-sf-inverse shadow-sm" style={{ backgroundColor: "var(--sf-primary)" }}>
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <StoreLogo ctx={ctx} size={34} />
            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold sm:text-lg" style={{ fontFamily: "var(--sf-heading)" }}>
                {store.name}
              </h1>
              <p className="truncate text-[11px] opacity-85">{theme.slogan || store.slogan || "Mercearia online"}</p>
            </div>
          </div>
          <CartButton ctx={ctx} className="!text-sf-inverse" style={{ backgroundColor: "var(--sf-line)" }} />
        </div>
        <div className="mx-auto flex max-w-7xl gap-2 px-4 pb-3">
          <SearchField ctx={ctx} placeholder="O que precisa hoje? arroz, óleo, sabão…" />
          <SortSelect ctx={ctx} className="hidden sm:block" />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-4">
        {theme.categories.show && ctx.categories.length > 0 && (
          <nav aria-label="Categorias" className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
            <button
              onClick={() => ctx.setCategory(null)}
              className="min-h-14 rounded-lg border px-2 text-xs font-bold"
              style={{
                borderColor: "color-mix(in oklab, var(--sf-text) 14%, transparent)",
                backgroundColor: ctx.category === null ? "var(--sf-secondary)" : "var(--sf-surface)",
              }}
            >
              Tudo
            </button>
            {ctx.categories.map((c) => (
              <button
                key={c}
                onClick={() => ctx.setCategory(c)}
                className="min-h-14 rounded-lg border px-2 text-xs font-bold"
                style={{
                  borderColor: "color-mix(in oklab, var(--sf-text) 14%, transparent)",
                  backgroundColor: ctx.category === c ? "var(--sf-secondary)" : "var(--sf-surface)",
                }}
              >
                <span className="line-clamp-2">{c}</span>
              </button>
            ))}
          </nav>
        )}

        {ctx.promos.length > 0 && !ctx.search && (
          <Section title="Ofertas da semana" subtitle="Economize nos produtos essenciais">
            <ProductGrid ctx={ctx} items={ctx.promos} variant="compact" perRow={5} />
          </Section>
        )}

        <Section
          title={ctx.category ?? "Todos os artigos"}
          subtitle={`${ctx.catalog.length} artigos · preço por unidade`}
        >
          <ProductGrid ctx={ctx} items={ctx.visible} variant="compact" perRow={Math.max(4, theme.products.perRow)} />
          <LoadMore ctx={ctx} />
        </Section>

        <div
          className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-lg p-4"
          style={{ backgroundColor: "var(--sf-secondary)" }}
        >
          <p className="inline-flex items-center gap-2 text-sm font-semibold">
            <ShoppingCart className="size-4" aria-hidden /> Encha o carrinho e envie o pedido pelo WhatsApp.
          </p>
        </div>
      </main>

      <StoreFooter ctx={ctx} />
      <MobileCartBar ctx={ctx} />
      <WhatsAppFab ctx={ctx} />
    </div>
  );
}
