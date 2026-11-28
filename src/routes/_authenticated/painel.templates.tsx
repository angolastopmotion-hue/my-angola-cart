import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Eye, Loader2, Monitor, Smartphone, Tablet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useMyStore } from "@/lib/useMyStore";
import { templateAllowed, useMyPlan } from "@/lib/plans";
import { UpgradeNotice } from "@/components/UpgradeNotice";
import { Crown } from "lucide-react";
import { mergeTheme, type ThemePatch } from "@/lib/storeTheme";
import { Storefront } from "@/components/store/Storefront";
import { PreviewFrame } from "@/components/store/PreviewFrame";
import { DEFAULT_TEMPLATE_ID, TEMPLATES, getTemplate } from "@/components/store/registry";
import type { StoreProduct } from "@/components/store/types";

export const Route = createFileRoute("/_authenticated/painel/templates")({
  component: TemplatesPage,
});

const DEVICES = {
  mobile: { label: "Celular", width: 390, icon: Smartphone },
  tablet: { label: "Tablet", width: 820, icon: Tablet },
  desktop: { label: "Computador", width: "100%" as const, icon: Monitor },
};
type DeviceKey = keyof typeof DEVICES;

function TemplatesPage() {
  const { data: store, isLoading } = useMyStore();
  const qc = useQueryClient();
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [device, setDevice] = useState<DeviceKey>("desktop");
  const [applying, setApplying] = useState<string | null>(null);
  const { data: modelosAtivos } = useQuery({
    queryKey: ["templates-ativos"],
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("platform_templates")
        .select("template_id")
        .eq("is_active", true);
      if (error) throw error;
      return (data ?? []).map((row) => row.template_id);
    },
  });
  const disponiveis = TEMPLATES.filter(
    (t) => modelosAtivos?.includes(t.id) !== false || t.id === store?.template,
  );

  const { data: produtos } = useQuery({
    queryKey: ["produtos-preview", store?.id],
    enabled: !!store,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, description, price_kz, promo_price_kz, stock, image_url, category, external_link, checkout_url, youtube_url")
        .eq("store_id", store!.id)
        .eq("is_active", true)
        .limit(40);
      if (error) throw error;
      return data as StoreProduct[];
    },
  });

  const { features, loading: planLoading } = useMyPlan();

  async function aplicar(id: string) {
    if (!store || applying || planLoading) return;
    if (!templateAllowed(features, id)) {
      toast.error("Este modelo premium está disponível nos planos pagos.");
      return;
    }
    setApplying(id);
    const { error } = await supabase
      .from("stores")
      .update({ template: id, draft_template: id })
      .eq("id", store.id);
    setApplying(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Modelo “${getTemplate(id).name}” aplicado à sua loja.`);
    qc.invalidateQueries({ queryKey: ["minha-loja"] });
  }

  if (isLoading) return <p className="py-16 text-center text-muted-foreground">carregando…</p>;

  if (!store) {
    return (
      <div className="surface mx-auto max-w-lg p-8 text-center">
        <p className="text-muted-foreground">Primeiro crie a sua loja para escolher um modelo.</p>
        <Button asChild variant="hero" className="mt-4">
          <Link to="/painel/loja">Configurar a loja</Link>
        </Button>
      </div>
    );
  }

  const ativo = store.template ?? DEFAULT_TEMPLATE_ID;
  const previewMeta = previewId ? getTemplate(previewId) : null;

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">Templates da Loja</h1>
        <p className="text-sm text-muted-foreground">
          Escolha o visual da sua loja. Os produtos, pedidos e clientes mantêm-se sempre iguais.
        </p>
      </div>

      {features.templates !== null && (
        <UpgradeNotice text="No plano Grátis você usa 2 modelos. Assine para liberar os 10 modelos premium." />
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {disponiveis.map((t) => {
          const isActive = t.id === ativo;
          const bloqueado = !templateAllowed(features, t.id);
          const cores = mergeTheme(t.defaults).colors;
          return (
            <article key={t.id} className="surface flex flex-col overflow-hidden">
              <div
                className="relative h-36 p-3"
                style={{ backgroundColor: cores.background }}
                aria-hidden
              >
                <div className="h-4 w-2/5 rounded" style={{ backgroundColor: cores.primary }} />
                <div className="mt-2 h-10 w-full rounded" style={{ backgroundColor: cores.secondary }} />
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-12 rounded"
                      style={{ backgroundColor: `color-mix(in oklab, ${cores.text} 12%, transparent)` }}
                    />
                  ))}
                </div>
                {isActive && (
                  <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-whatsapp px-2 py-0.5 text-[10px] font-bold text-whatsapp-foreground">
                    <Check className="size-3" /> Em uso
                  </span>
                )}
                {bloqueado && !isActive && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                    <Crown className="size-3" /> Premium
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-1.5 p-4">
                <h2 className="text-base font-bold">{t.name}</h2>
                <p className="text-xs text-muted-foreground">{t.description}</p>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Ideal para: {t.ideal}
                </p>
                <div className="mt-auto flex flex-wrap gap-2 pt-3">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => setPreviewId(t.id)}>
                    <Eye /> Visualizar
                  </Button>
                  <Button
                    variant={isActive ? "secondary" : "hero"}
                    size="sm"
                    className="flex-1"
                    disabled={planLoading || isActive || bloqueado || !!applying}
                    onClick={() => aplicar(t.id)}
                  >
                    {applying === t.id && <Loader2 className="size-4 animate-spin" />}
                    {isActive ? "Em uso" : bloqueado ? "Premium" : "Usar este modelo"}
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <Dialog open={!!previewId} onOpenChange={(o) => !o && setPreviewId(null)}>
        <DialogContent className="max-w-[min(96vw,1200px)]">
          <DialogHeader>
            <DialogTitle className="text-left">Pré-visualização · {previewMeta?.name}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1 rounded-lg bg-secondary p-1">
              {(Object.keys(DEVICES) as DeviceKey[]).map((k) => {
                const D = DEVICES[k];
                return (
                  <button
                    key={k}
                    onClick={() => setDevice(k)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                      device === k ? "bg-background shadow-sm" : "text-muted-foreground"
                    }`}
                  >
                    <D.icon className="size-3.5" /> {D.label}
                  </button>
                );
              })}
            </div>
            {previewId && previewId !== ativo && (
              <Button variant="hero" size="sm" disabled={!templateAllowed(features, previewId)} onClick={() => aplicar(previewId)}>
                Usar este modelo
              </Button>
            )}
          </div>
          {previewMeta && (
            <PreviewFrame width={DEVICES[device].width} height="66vh">
              <Storefront
                store={store}
                products={produtos ?? []}
                theme={mergeTheme(previewMeta.defaults, (store.theme ?? {}) as ThemePatch)}
                templateId={previewMeta.id}
                preview
              />
            </PreviewFrame>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
