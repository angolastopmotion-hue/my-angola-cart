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
    const titulo = `Loja ${nome} — compre pelo WhatsApp`;
    const desc = `Veja o catálogo, os preços em R$ e faça o seu pedido pelo WhatsApp na loja ${nome}.`;
    return {
      meta: [
        { title: titulo },
        { name: "description", content: desc },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { property: "og:title", content: titulo },
        { property: "og:description", content: desc },
      ],
    };
  },
});

type StoreRow = StoreInfo & { template: string | null; theme: unknown };

function LojaPublica() {
  const { slug } = Route.useParams();

  const { data: catalog, isLoading, error } = useQuery({
    queryKey: ["loja", slug],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("public_storefront", { _slug: slug });
      if (error) throw error;
      return data as unknown as { store: StoreRow; products: StoreProduct[]; plan: import("@/lib/plans").PlanCode } | null;
    },
  });
  const store = catalog?.store;
  const produtos = catalog?.products;
  if (error) return <div className="mx-auto max-w-lg px-4 py-16 text-center"><h1 className="text-xl font-bold">Não foi possível carregar a loja</h1><p className="mt-3 text-muted-foreground">Tente novamente em instantes.</p><Button className="mt-4" onClick={() => window.location.reload()}>Tentar novamente</Button></div>;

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
          Esta loja não existe ou está temporariamente inativa.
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
      plan={catalog?.plan}
      preview={false}
    />
  );
}
