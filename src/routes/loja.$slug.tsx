import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Storefront } from "@/components/store/Storefront";
import { DEFAULT_TEMPLATE_ID, getTemplate } from "@/components/store/registry";
import { mergeTheme, type ThemePatch } from "@/lib/storeTheme";
import type { StoreInfo, StoreProduct } from "@/components/store/types";

export const Route = createFileRoute("/loja/$slug")({
  component: LojaPublica,
  head: ({ params }) => {
    const nome = params.slug.replace(/-/g, " ");
    const titulo = `Loja ${nome} — encomende pelo WhatsApp`;
    const desc = `Veja o catálogo, os preços em Kz e faça o seu pedido pelo WhatsApp na loja ${nome}.`;
    return {
      meta: [
        { title: titulo },
        { name: "description", content: desc },
        { property: "og:title", content: titulo },
        { property: "og:description", content: desc },
      ],
    };
  },
});

type StoreRow = StoreInfo & { template: string | null; theme: unknown };

function LojaPublica() {
  const { slug } = Route.useParams();

  const { data: store, isLoading } = useQuery({
    queryKey: ["loja", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select(
          "id, name, slug, whatsapp, description, logo_url, slogan, template, theme, address, city, province, map_url, latitude, longitude, opening_hours, location_note, show_location",
        )

        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      return data as StoreRow | null;
    },
  });

  const { data: produtos } = useQuery({
    queryKey: ["loja-produtos", store?.id],
    enabled: !!store,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, name, description, price_kz, promo_price_kz, stock, image_url, category, external_link, checkout_url, youtube_url",
        )
        .eq("store_id", store!.id)
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as StoreProduct[];
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-muted" />
        <div className="mt-6 h-40 w-full animate-pulse rounded-2xl bg-muted" />
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-56 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold">Loja não encontrada</h1>
        <p className="text-sm text-muted-foreground">
          Esta loja não existe ou está temporariamente inactiva.
        </p>
        <Button asChild variant="hero">
          <Link to="/">Criar a minha loja no VendaZap</Link>
        </Button>
      </div>
    );
  }

  const templateId = store.template ?? DEFAULT_TEMPLATE_ID;
  const theme = mergeTheme(getTemplate(templateId).defaults, (store.theme ?? {}) as ThemePatch);

  return (
    <Storefront
      store={store}
      products={produtos ?? []}
      theme={theme}
      templateId={templateId}
      preview={false}
    />
  );
}
