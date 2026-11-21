import { Clock, MapPin, Bike } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import {
  CartButton,
  CategoryChips,
  LoadMore,
  MobileCartBar,
  Price,
  ProductGrid,
  SearchField,
  Section,
  SfButton,
  StoreFooter,
  StoreLogo,
  WhatsAppFab,
} from "../parts";
import type { StorefrontCtx } from "../types";

export default function RestaurantDelivery({ ctx }: { ctx: StorefrontCtx }) {
  const { store, theme } = ctx;
  const populares = ctx.bestSellers.slice(0, 3);

  return (
    <div className="pb-24 sm:pb-0">
      <section
        className="relative flex min-h-[15rem] items-end px-4 py-8 text-sf-inverse sm:min-h-[22rem]"
        style={{
          backgroundColor: "var(--sf-primary)",
          backgroundImage: theme.banner.imageUrl
            ? `linear-gradient(0deg, rgba(0,0,0,.72), rgba(0,0,0,.15)), url(${theme.banner.imageUrl})`
            : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <StoreLogo ctx={ctx} size={52} />
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-bold sm:text-4xl" style={{ fontFamily: "var(--sf-heading)" }}>
                {store.name}
              </h1>
              <p className="line-clamp-2 text-sm opacity-90">
                {theme.banner.subtitle || theme.slogan || store.description || "Cozinha de casa, entregue a você."}
              </p>
            </div>
          </div>
          <CartButton ctx={ctx} />
        </div>
      </section>

      <div className="border-b bg-sf-surface" style={{ borderColor: "color-mix(in oklab, var(--sf-text) 12%, transparent)" }}>
        <ul className="mx-auto flex max-w-5xl flex-wrap gap-x-5 gap-y-2 px-4 py-3 text-xs">
          <li className="inline-flex items-center gap-1.5">
            <Clock className="size-4 shrink-0" style={{ color: "var(--sf-primary)" }} aria-hidden /> Consulte os horários da loja
          </li>
          <li className="inline-flex items-center gap-1.5">
            <MapPin className="size-4 shrink-0" style={{ color: "var(--sf-primary)" }} aria-hidden /> Entrega combinada pelo WhatsApp
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Bike className="size-4 shrink-0" style={{ color: "var(--sf-primary)" }} aria-hidden /> Prazo de entrega a combinar
          </li>
        </ul>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <SearchField ctx={ctx} placeholder="Buscar prato…" />
        <div className="mt-4">
          <CategoryChips ctx={ctx} />
        </div>

        {populares.length > 0 && !ctx.search && (
          <Section title="Destaques do cardápio" subtitle="Escolha seu próximo pedido">
            <div className="grid gap-3 sm:grid-cols-3">
              {populares.map((p) => (
                <button
                  key={p.id}
                  onClick={() => ctx.openProduct(p)}
                  className="overflow-hidden rounded-lg border bg-sf-surface text-left"
                  style={{ borderColor: "color-mix(in oklab, var(--sf-text) 12%, transparent)" }}
                >
                  <ProductImage path={p.image_url} alt={p.name} className="aspect-[16/10] w-full" />
                  <div className="p-3">
                    <p className="line-clamp-1 text-sm font-bold">{p.name}</p>
                    <Price p={p} ctx={ctx} className="mt-1 text-sm" />
                  </div>
                </button>
              ))}
            </div>
          </Section>
        )}

        <Section title={ctx.category ?? "Cardápio"} subtitle={`${ctx.catalog.length} pratos`}>
          <ul className="grid gap-3">
            {ctx.visible.map((p) => (
              <li
                key={p.id}
                className="flex items-stretch gap-3 overflow-hidden rounded-lg border bg-sf-surface"
                style={{ borderColor: "color-mix(in oklab, var(--sf-text) 12%, transparent)" }}
              >
                <button onClick={() => ctx.openProduct(p)} className="shrink-0" aria-label={`Ver ${p.name}`}>
                  <ProductImage path={p.image_url} alt={p.name} width={320} className="size-24 sm:size-32" />
                </button>
                <div className="flex min-w-0 flex-1 flex-col gap-1 py-2.5 pr-2.5">
                  <p className="text-sm font-bold leading-snug" style={{ fontFamily: "var(--sf-heading)" }}>
                    {p.name}
                  </p>
                  {p.description && <p className="line-clamp-2 break-words text-xs opacity-65">{p.description}</p>}
                  <button onClick={() => ctx.openProduct(p)} className="min-h-11 text-left text-xs font-semibold underline">Ver descrição completa</button>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                    <Price p={p} ctx={ctx} className="text-sm" />
                    <SfButton className="min-h-9 px-3 text-xs" disabled={p.stock <= 0} onClick={() => ctx.addToCart(p)}>
                      Adicionar
                    </SfButton>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {!ctx.visible.length && <ProductGrid ctx={ctx} items={[]} />}
          <LoadMore ctx={ctx} />
        </Section>

        <div className="mt-8 rounded-lg p-5 text-center" style={{ backgroundColor: "var(--sf-secondary)" }}>
          <p className="text-sm font-bold">Pedidos grandes ou reservas?</p>
          <a href={ctx.whatsappLink} target="_blank" rel="noreferrer" className="mt-3 inline-block">
            <SfButton className="min-h-11">{theme.whatsapp.buttonText || "Pedir pelo WhatsApp"}</SfButton>
          </a>
        </div>
      </main>

      <StoreFooter ctx={ctx} />
      <MobileCartBar ctx={ctx} />
      <WhatsAppFab ctx={ctx} />
    </div>
  );
}
