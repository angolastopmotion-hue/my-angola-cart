import {
  CartButton,
  CategoryChips,
  LoadMore,
  MobileCartBar,
  ProductGrid,
  SearchField,
  SortSelect,
  StoreFooter,
  StoreLogo,
  WhatsAppFab,
} from "../parts";
import type { StorefrontCtx } from "../types";

export default function MinimalStore({ ctx }: { ctx: StorefrontCtx }) {
  const { store, theme } = ctx;
  return (
    <div className="pb-24 sm:pb-0">
      <header className="border-b" style={{ borderColor: "color-mix(in oklab, var(--sf-text) 10%, transparent)" }}>
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-5">
          <div className="flex min-w-0 items-center gap-3">
            <StoreLogo ctx={ctx} size={36} />
            <h1
              className="truncate text-xl font-light uppercase tracking-[0.22em] sm:text-2xl"
              style={{ fontFamily: "var(--sf-heading)" }}
            >
              {store.name}
            </h1>
          </div>
          <CartButton ctx={ctx} className="bg-transparent !text-current border" />
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-5 pt-12 text-center sm:pt-20">
        <h2 className="mx-auto max-w-2xl text-3xl font-light leading-tight sm:text-5xl" style={{ fontFamily: "var(--sf-heading)" }}>
          {theme.banner.title || theme.slogan || store.slogan || "Peças escolhidas com cuidado"}
        </h2>
        <p className="mx-auto mt-4 max-w-md text-sm opacity-60">
          {theme.banner.subtitle || store.description || "Uma selecção pequena, feita para durar."}
        </p>
      </section>

      {theme.banner.imageUrl && (
        <div className="mx-auto mt-10 max-w-5xl px-5">
          <img
            src={theme.banner.imageUrl}
            alt=""
            loading="lazy"
            className="h-56 w-full rounded-sm object-cover sm:h-[26rem]"
          />
        </div>
      )}

      <main className="mx-auto max-w-5xl px-5 py-14">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchField ctx={ctx} placeholder="Procurar…" />
          <SortSelect ctx={ctx} />
        </div>
        <div className="mt-4">
          <CategoryChips ctx={ctx} />
        </div>

        <div className="mt-10">
          <ProductGrid ctx={ctx} items={ctx.visible} variant="minimal" perRow={Math.min(3, theme.products.perRow)} aspect="aspect-[4/5]" />
          <LoadMore ctx={ctx} />
        </div>
      </main>

      <StoreFooter ctx={ctx} />
      <MobileCartBar ctx={ctx} />
      <WhatsAppFab ctx={ctx} />
    </div>
  );
}
