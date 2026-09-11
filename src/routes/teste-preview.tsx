import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Storefront } from "@/components/store/Storefront";
import { PreviewFrame } from "@/components/store/PreviewFrame";
import { getTemplate } from "@/components/store/registry";
import { mergeTheme } from "@/lib/storeTheme";
import type { StoreInfo, StoreProduct } from "@/components/store/types";

export const Route = createFileRoute("/teste-preview")({
  ssr: false,
  component: TestePreview,
});

function TestePreview() {
  const { data } = useQuery({
    queryKey: ["teste-preview"],
    queryFn: async () => {
      const { data: store } = await supabase
        .from("stores")
        .select("id, name, slug, whatsapp, description, logo_url, slogan")
        .eq("slug", "eka-electro")
        .maybeSingle();
      const { data: prods } = await supabase
        .from("products")
        .select("id, name, description, price_kz, promo_price_kz, stock, image_url, category, external_link, youtube_url")
        .eq("store_id", (store as StoreInfo).id);
      return { store: store as StoreInfo, prods: (prods ?? []) as StoreProduct[] };
    },
  });
  if (!data) return <p>a carregar</p>;
  const t = getTemplate("dark-premium");
  return (
    <div className="p-4">
      <PreviewFrame width={390} height="600px">
        <Storefront store={data.store} products={data.prods} theme={mergeTheme(t.defaults)} templateId={t.id} preview />
      </PreviewFrame>
    </div>
  );
}
