import { Cpu, ShieldCheck, Truck } from "lucide-react";
import {
  CartButton,
  CategoryChips,
  LoadMore,
  MobileCartBar,
  ProductGrid,
  SearchField,
  Section,
  SfButton,
  SortSelect,
  StoreFooter,
  StoreLogo,
  WhatsAppFab,
} from "../parts";
import type { StorefrontCtx } from "../types";
import { isSafeUrl } from "../parts";

export default function TechStore({ ctx }: { ctx: StorefrontCtx }) {
  const { store, theme } = ctx;
  const bannerLink = isSafeUrl(theme.banner.ctaLink) ? theme.banner.ctaLink : ctx.whatsappLink;
  const byCategory = ctx.categories.slice(0, 3);

  return (
    <div className="pb-24 sm:pb-0">
      <header className="sticky top-0 z-30 text-sf-inverse" style={{ backgroundColor: "var(--sf-primary)" }}>
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <StoreLogo ctx={ctx} size={34} />
            <h1 className="truncate text-base font-bold sm:text-lg" style={{ fontFamily: "var(--sf-heading)" }}>
              {store.name}
            </h1>
          </div>
          <CartButton ctx={ctx} className="!text-sf-inverse" style={{ backgroundColor: "var(--sf-line)" }} />
        </div>
        <div className="mx-auto flex max-w-6xl gap-2 px-4 pb-3">
          <SearchField ctx={ctx} placeholder="Buscar celular, PC, acessório…" />
          <SortSelect ctx={ctx} className="hidden sm:block" />
        </div>
      </header>

      <div className="border-b bg-sf-surface/70" style={{ borderColor: "color-mix(in oklab, var(--sf-text) 12%, transparent)" }}>
        <div className="mx-auto max-w-6xl px-4 py-2">
          <CategoryChips ctx={ctx} />
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div
            className="rounded-lg p-6 text-sf-inverse sm:p-8"
            style={{
              backgroundColor: "var(--sf-primary)",
              backgroundImage: theme.banner.imageUrl
                ? `linear-gradient(90deg, rgba(0,0,0,.7), rgba(0,0,0,.2)), url(${theme.banner.imageUrl})`
                : undefined,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest opacity-85">
              <Cpu className="size-4" aria-hidden /> Tecnologia
            </p>
            <h2 className="mt-3 text-2xl font-bold leading-tight sm:text-4xl" style={{ fontFamily: "var(--sf-heading)" }}>
              {theme.banner.title || "Equipamento novo, preço justo"}
            </h2>
            <p className="mt-2 max-w-md text-sm opacity-90">
              {theme.banner.subtitle || store.description || "Celulares, computadores e acessórios para o seu dia a dia."}
            </p>
            <a href={bannerLink} target="_blank" rel="noreferrer" className="mt-5 inline-block">
              <SfButton className="min-h-11" style={{ backgroundColor: "var(--sf-secondary)", color: "var(--ink)" }}>
                {theme.banner.ctaText || "Falar com um técnico"}
              </SfButton>
            </a>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {[
              { icon: ShieldCheck, t: "Detalhes do produto", d: "Confira as informações antes de comprar" },
              { icon: Truck, t: "Entrega a combinar", d: "Consulte condições pelo WhatsApp" },
              { icon: Cpu, t: "Contato direto", d: "Converse com a loja antes de escolher" },
            ].map((f) => (
              <li
                key={f.t}
                className="flex items-start gap-3 rounded-lg border bg-sf-surface/80 p-3"
                style={{ borderColor: "color-mix(in oklab, var(--sf-text) 12%, transparent)" }}
              >
                <f.icon className="mt-0.5 size-5 shrink-0" style={{ color: "var(--sf-primary)" }} aria-hidden />
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{f.t}</p>
                  <p className="text-xs opacity-65">{f.d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {ctx.promos.length > 0 && !ctx.search && (
          <Section title="Destaques em promoção">
            <ProductGrid ctx={ctx} items={ctx.promos.slice(0, 4)} perRow={4} />
          </Section>
        )}

        {!ctx.search && !ctx.category &&
          byCategory.map((c) => {
            const items = ctx.products.filter((p) => (p.category ?? "").trim() === c).slice(0, 4);
            if (!items.length) return null;
            return (
              <Section key={c} title={c} subtitle="Categoria">
                <ProductGrid ctx={ctx} items={items} perRow={4} />
              </Section>
            );
          })}

        <Section title={ctx.category ?? "Novidades"} subtitle={`${ctx.catalog.length} produtos`}>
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
