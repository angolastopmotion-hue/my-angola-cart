import { Sparkles } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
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

export default function Fashion({ ctx }: { ctx: StorefrontCtx }) {
  const { store, theme } = ctx;
  const bannerLink = isSafeUrl(theme.banner.ctaLink) ? theme.banner.ctaLink : ctx.whatsappLink;
  const gallery = ctx.products.filter((p) => p.image_url).slice(0, 6);

  return (
    <div className="pb-24 sm:pb-0">
      <header className="sticky top-0 z-30 bg-sf-surface/90 backdrop-blur">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <StoreLogo ctx={ctx} size={34} />
            <h1 className="truncate text-lg font-bold tracking-tight sm:text-xl" style={{ fontFamily: "var(--sf-heading)" }}>
              {store.name}
            </h1>
          </div>
          <CartButton ctx={ctx} />
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-2">
          <CategoryChips ctx={ctx} />
        </div>
      </header>

      <section
        className="relative flex min-h-[18rem] items-end px-4 py-10 text-sf-inverse sm:min-h-[30rem]"
        style={{
          backgroundColor: "var(--sf-primary)",
          backgroundImage: theme.banner.imageUrl
            ? `linear-gradient(0deg, rgba(0,0,0,.62), rgba(0,0,0,.1)), url(${theme.banner.imageUrl})`
            : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="mx-auto w-full max-w-6xl">
          <p className="text-xs uppercase tracking-[0.3em] opacity-85">Nova coleção</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold leading-none sm:text-6xl" style={{ fontFamily: "var(--sf-heading)" }}>
            {theme.banner.title || theme.slogan || "Estilo que fala por si"}
          </h2>
          <p className="mt-3 max-w-md text-sm opacity-90">{theme.banner.subtitle || store.description}</p>
          <a href={bannerLink} target="_blank" rel="noreferrer" className="mt-6 inline-block">
            <SfButton className="min-h-12 px-6" style={{ backgroundColor: "var(--card)", color: "var(--ink)" }}>
              {theme.banner.ctaText || "Ver coleção"}
            </SfButton>
          </a>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <SearchField ctx={ctx} placeholder="Buscar peça…" />

        {ctx.promos.length > 0 && !ctx.search && (
          <Section title="Selecionados" subtitle="Peças com preço especial">
            <ProductGrid ctx={ctx} items={ctx.promos.slice(0, 3)} perRow={3} aspect="aspect-[3/4]" />
          </Section>
        )}

        <Section title={ctx.category ?? "Coleção completa"} subtitle={`${ctx.catalog.length} peças`}>
          <ProductGrid ctx={ctx} items={ctx.visible} aspect="aspect-[3/4]" />
          <LoadMore ctx={ctx} />
        </Section>

        {gallery.length >= 3 && (
          <Section title="Galeria" subtitle="Um olhar rápido pela loja">
            <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
              {gallery.map((p) => (
                <button key={p.id} onClick={() => ctx.openProduct(p)} aria-label={`Ver ${p.name}`} className="overflow-hidden rounded-lg">
                  <ProductImage path={p.image_url} alt={p.name} className="aspect-square w-full transition-transform hover:scale-105" />
                </button>
              ))}
            </div>
          </Section>
        )}

        <div
          className="mt-10 rounded-lg px-5 py-8 text-center"
          style={{ backgroundColor: "var(--sf-secondary)" }}
        >
          <Sparkles className="mx-auto size-6" aria-hidden />
          <p className="mt-2 text-base font-bold" style={{ fontFamily: "var(--sf-heading)" }}>
            Quer saber das novidades primeiro?
          </p>
          <p className="mt-1 text-sm opacity-75">Fale com a loja pelo WhatsApp e receba as próximas entradas.</p>
          <a href={ctx.whatsappLink} target="_blank" rel="noreferrer" className="mt-4 inline-block">
            <SfButton className="min-h-11">{theme.whatsapp.buttonText || "Falar com a loja"}</SfButton>
          </a>
        </div>
      </main>

      <StoreFooter ctx={ctx} />
      <MobileCartBar ctx={ctx} />
      <WhatsAppFab ctx={ctx} />
    </div>
  );
}
