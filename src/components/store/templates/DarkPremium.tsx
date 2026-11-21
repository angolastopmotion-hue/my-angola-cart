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

export default function DarkPremium({ ctx }: { ctx: StorefrontCtx }) {
  const { store, theme } = ctx;
  const bannerLink = isSafeUrl(theme.banner.ctaLink) ? theme.banner.ctaLink : ctx.whatsappLink;
  const hero = ctx.promos[0] ?? ctx.products[0];

  return (
    <div className="pb-24 sm:pb-0">
      <header className="sticky top-0 z-30 border-b border-sf-line bg-sf-surface/95 backdrop-blur">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <StoreLogo ctx={ctx} size={34} />
            <h1
              className="truncate text-lg font-semibold uppercase tracking-[0.18em]"
              style={{ fontFamily: "var(--sf-heading)", color: "var(--sf-primary)" }}
            >
              {store.name}
            </h1>
          </div>
          <CartButton ctx={ctx} className="text-sf-text" />
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-2">
          <CategoryChips ctx={ctx} />
        </div>
      </header>

      <section
        className="relative flex min-h-[20rem] items-center px-4 py-14 sm:min-h-[32rem]"
        style={{
          backgroundImage: theme.banner.imageUrl
            ? `linear-gradient(90deg, rgba(0,0,0,.9), rgba(0,0,0,.35)), url(${theme.banner.imageUrl})`
            : "radial-gradient(120% 120% at 10% 0%, rgba(255,255,255,.08), transparent 60%)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="mx-auto w-full max-w-6xl">
          <p className="text-[11px] uppercase tracking-[0.4em]" style={{ color: "var(--sf-primary)" }}>
            Coleção exclusiva
          </p>
          <h2 className="mt-4 max-w-2xl text-3xl font-semibold leading-tight sm:text-6xl" style={{ fontFamily: "var(--sf-heading)" }}>
            {theme.banner.title || theme.slogan || "Peças raras, escolhidas a dedo"}
          </h2>
          <p className="mt-4 max-w-lg text-sm opacity-70">{theme.banner.subtitle || store.description}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href={bannerLink} target="_blank" rel="noreferrer">
              <SfButton className="min-h-12 px-7 text-sf-text">{theme.banner.ctaText || "Explorar"}</SfButton>
            </a>
            {hero && (
              <button
                onClick={() => ctx.openProduct(hero)}
                className="min-h-12 rounded-lg border border-sf-line px-6 text-sm font-semibold hover:border-sf-line"
              >
                Ver destaque
              </button>
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="max-w-md">
          <SearchField ctx={ctx} placeholder="Buscar peça…" />
        </div>

        {ctx.bestSellers.length > 0 && !ctx.search && (
          <Section title="Coleção em destaque" subtitle="Seleção da casa">
            <ProductGrid ctx={ctx} items={ctx.bestSellers.slice(0, 4)} variant="dark" perRow={4} />
          </Section>
        )}

        <Section title={ctx.category ?? "Todas as peças"} subtitle={`${ctx.catalog.length} artigos`}>
          <ProductGrid ctx={ctx} items={ctx.visible} variant="dark" />
          <LoadMore ctx={ctx} />
        </Section>
      </main>

      <StoreFooter ctx={ctx} />
      <MobileCartBar ctx={ctx} />
      <WhatsAppFab ctx={ctx} />
    </div>
  );
}
