import { Heart } from "lucide-react";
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

export default function Beauty({ ctx }: { ctx: StorefrontCtx }) {
  const { store, theme } = ctx;
  const bannerLink = isSafeUrl(theme.banner.ctaLink) ? theme.banner.ctaLink : ctx.whatsappLink;
  return (
    <div className="pb-24 sm:pb-0">
      <header className="sticky top-0 z-30 bg-sf-surface/90 backdrop-blur">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <StoreLogo ctx={ctx} size={34} />
            <div className="min-w-0">
              <h1 className="truncate text-lg font-semibold" style={{ fontFamily: "var(--sf-heading)" }}>
                {store.name}
              </h1>
              <p className="truncate text-[11px] italic opacity-60">{theme.slogan || store.slogan || "beleza e cuidado"}</p>
            </div>
          </div>
          <CartButton ctx={ctx} />
        </div>
      </header>

      <section
        className="mx-4 mt-3 overflow-hidden rounded-lg px-6 py-12 text-center sm:mx-auto sm:max-w-6xl sm:py-20"
        style={{
          backgroundColor: "var(--sf-secondary)",
          backgroundImage: theme.banner.imageUrl
            ? `linear-gradient(0deg, rgba(255,255,255,.55), rgba(255,255,255,.35)), url(${theme.banner.imageUrl})`
            : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <Heart className="mx-auto size-6" style={{ color: "var(--sf-primary)" }} aria-hidden />
        <h2 className="mx-auto mt-3 max-w-xl text-3xl font-semibold leading-tight sm:text-5xl" style={{ fontFamily: "var(--sf-heading)" }}>
          {theme.banner.title || "O seu ritual de beleza começa aqui"}
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm opacity-75">
          {theme.banner.subtitle || store.description || "Perfumes, cosméticos e cuidados escolhidos com carinho."}
        </p>
        <a href={bannerLink} target="_blank" rel="noreferrer" className="mt-6 inline-block">
          <SfButton className="min-h-12 px-7">{theme.banner.ctaText || "Falar com a loja"}</SfButton>
        </a>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mx-auto max-w-xl">
          <SearchField ctx={ctx} placeholder="Buscar perfume, creme…" />
        </div>
        <div className="mt-4 flex justify-center">
          <CategoryChips ctx={ctx} className="justify-center" />
        </div>

        {ctx.bestSellers.length > 0 && !ctx.search && (
          <Section title="Favoritos da casa" subtitle="Produtos para conhecer">
            <ProductGrid ctx={ctx} items={ctx.bestSellers.slice(0, 3)} perRow={3} aspect="aspect-[4/5]" />
          </Section>
        )}

        {ctx.promos.length > 0 && !ctx.search && (
          <Section title="Ofertas" subtitle="Preços especiais desta semana">
            <ProductGrid ctx={ctx} items={ctx.promos.slice(0, 3)} perRow={3} aspect="aspect-[4/5]" />
          </Section>
        )}

        <Section title={ctx.category ?? "Todos os produtos"} subtitle={`${ctx.catalog.length} produtos`}>
          <ProductGrid ctx={ctx} items={ctx.visible} aspect="aspect-[4/5]" />
          <LoadMore ctx={ctx} />
        </Section>
      </main>

      <StoreFooter ctx={ctx} />
      <MobileCartBar ctx={ctx} />
      <WhatsAppFab ctx={ctx} />
    </div>
  );
}
