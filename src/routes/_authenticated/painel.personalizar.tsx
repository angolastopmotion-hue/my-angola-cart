import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Loader2, Monitor, Rocket, Save, Smartphone, Tablet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useMyStore } from "@/lib/useMyStore";
import { templateAllowed, useMyPlan } from "@/lib/plans";
import { UpgradeNotice } from "@/components/UpgradeNotice";
import {
  COLOR_PRESETS,
  FONTS,
  mergeTheme,
  type FontKey,
  type StoreTheme,
  type ThemePatch,
} from "@/lib/storeTheme";
import { Storefront } from "@/components/store/Storefront";
import { PreviewFrame } from "@/components/store/PreviewFrame";
import { DEFAULT_TEMPLATE_ID, TEMPLATES, getTemplate } from "@/components/store/registry";
import type { StoreProduct } from "@/components/store/types";

export const Route = createFileRoute("/_authenticated/painel/personalizar")({
  component: Personalizar,
});

const DEVICES = {
  mobile: { label: "Celular", width: 390, icon: Smartphone },
  tablet: { label: "Tablet", width: 820, icon: Tablet },
  desktop: { label: "Computador", width: "100%" as const, icon: Monitor },
};
type DeviceKey = keyof typeof DEVICES;

function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function Bloco({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="surface grid gap-3 p-4">
      <h2 className="text-sm font-bold">{title}</h2>
      {children}
    </section>
  );
}

function CorInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
      <span className="text-xs font-medium">{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          aria-label={label}
          onChange={(e) => onChange(e.target.value)}
          className="size-8 cursor-pointer rounded border border-border bg-transparent"
        />
        <span className="w-16 text-[11px] uppercase text-muted-foreground">{value}</span>
      </span>
    </label>
  );
}

function Personalizar() {
  const { data: store, isLoading } = useMyStore();
  const qc = useQueryClient();
  const [device, setDevice] = useState<DeviceKey>("desktop");
  const [templateId, setTemplateId] = useState(DEFAULT_TEMPLATE_ID);
  const [theme, setTheme] = useState<StoreTheme>(mergeTheme());
  const [busy, setBusy] = useState<"draft" | "publish" | null>(null);
  const [carregado, setCarregado] = useState(false);
  const { features, loading: planLoading } = useMyPlan();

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

  useEffect(() => {
    if (!store || carregado) return;
    const tid = store.draft_template ?? store.template ?? DEFAULT_TEMPLATE_ID;
    setTemplateId(tid);
    setTheme(
      mergeTheme(
        getTemplate(tid).defaults,
        (store.theme ?? {}) as ThemePatch,
        (store.draft_theme ?? {}) as ThemePatch,
      ),
    );
    setCarregado(true);
  }, [store, carregado]);

  const categorias = useMemo(() => {
    const set = new Set<string>();
    (produtos ?? []).forEach((p) => p.category && set.add(p.category.trim()));
    return [...set].sort((a, b) => a.localeCompare(b, "pt"));
  }, [produtos]);

  function patch(p: ThemePatch) {
    setTheme((t) => mergeTheme(t, p));
  }

  function trocarTemplate(id: string) {
    setTemplateId(id);
    setTheme((t) => mergeTheme(getTemplate(id).defaults, t as ThemePatch));
  }

  async function guardar(modo: "draft" | "publish") {
    if (!store || busy || planLoading) return;
    if (!features.customize) {
      toast.error("A personalização está disponível nos planos pagos. Assine para publicar.");
      return;
    }
    if (!templateAllowed(features, templateId)) {
      toast.error("Este modelo premium está disponível nos planos pagos.");
      return;
    }
    setBusy(modo);
    const themeJson = JSON.parse(JSON.stringify(theme)) as Exclude<Json, null>;
    const payload =
      modo === "draft"
        ? { draft_theme: themeJson, draft_template: templateId }
        : {
            theme: themeJson,
            template: templateId,
            draft_theme: themeJson,
            draft_template: templateId,
            logo_url: theme.logoUrl || store.logo_url || null,
            slogan: theme.slogan || null,
          };
    const { error } = await supabase.from("stores").update(payload).eq("id", store.id);
    setBusy(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(modo === "draft" ? "Rascunho salvo. A loja pública não mudou." : "Alterações publicadas na sua loja!");
    qc.invalidateQueries({ queryKey: ["minha-loja"] });
  }

  if (isLoading) return <p className="py-16 text-center text-muted-foreground">carregando…</p>;

  if (!store) {
    return (
      <div className="surface mx-auto max-w-lg p-8 text-center">
        <p className="text-muted-foreground">Crie primeiro a sua loja para a personalizar.</p>
        <Button asChild variant="hero" className="mt-4">
          <Link to="/painel/loja">Configurar a loja</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl">Personalizar Loja</h1>
          <p className="text-sm text-muted-foreground">
            Veja as mudanças na hora. Só ficam públicas quando publicar.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          <Button variant="outline" size="sm" disabled={!!busy || planLoading || !features.customize} onClick={() => guardar("draft")}>
            {busy === "draft" ? <Loader2 className="size-4 animate-spin" /> : <Save />} Rascunho
          </Button>
          <Button variant="hero" size="sm" disabled={!!busy || planLoading || !features.customize} onClick={() => guardar("publish")}>
            {busy === "publish" ? <Loader2 className="size-4 animate-spin" /> : <Rocket />} Publicar
          </Button>
        </div>
      </div>

      {!features.customize && (
        <UpgradeNotice text="Você pode visualizar alterações aqui; salvar e publicar estão disponíveis a partir do plano Semanal." />
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <div className="grid content-start gap-4">
          <Bloco title="Modelo">
            <select
              aria-label="Modelo da loja"
              value={templateId}
              onChange={(e) => trocarTemplate(e.target.value)}
              className="h-10 rounded-md border border-input bg-background px-2 text-sm"
            >
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                  {templateAllowed(features, t.id) ? "" : " (Premium)"}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">{getTemplate(templateId).description}</p>
          </Bloco>

          <Bloco title="Identidade">
            <Campo label="Slogan">
              <Input value={theme.slogan} onChange={(e) => patch({ slogan: e.target.value })} placeholder="A sua frase curta" />
            </Campo>
            <Campo label="Link do logótipo">
              <Input
                type="url"
                inputMode="url"
                value={theme.logoUrl}
                onChange={(e) => patch({ logoUrl: e.target.value })}
                placeholder="https://…/logo.png"
              />
            </Campo>
            <Campo label="Link do ícone (favicon)">
              <Input
                type="url"
                inputMode="url"
                value={theme.faviconUrl}
                onChange={(e) => patch({ faviconUrl: e.target.value })}
                placeholder="https://…/icone.png"
              />
            </Campo>
          </Bloco>

          <Bloco title="Cores">
            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => patch({ colors: p.colors })}
                  className="flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-semibold"
                >
                  <span className="size-3 rounded-full" style={{ backgroundColor: p.colors.primary }} />
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid gap-2">
              <CorInput label="Principal" value={theme.colors.primary} onChange={(v) => patch({ colors: { primary: v } })} />
              <CorInput label="Secundária" value={theme.colors.secondary} onChange={(v) => patch({ colors: { secondary: v } })} />
              <CorInput label="Botões" value={theme.colors.button} onChange={(v) => patch({ colors: { button: v } })} />
              <CorInput label="Texto" value={theme.colors.text} onChange={(v) => patch({ colors: { text: v } })} />
              <CorInput label="Fundo" value={theme.colors.background} onChange={(v) => patch({ colors: { background: v } })} />
              <CorInput label="Preços" value={theme.colors.price} onChange={(v) => patch({ colors: { price: v } })} />
            </div>
          </Bloco>

          <Bloco title="Tipografia">
            <Campo label="Texto">
              <select
                aria-label="Tipo de letra do texto"
                value={theme.font}
                onChange={(e) => patch({ font: e.target.value as FontKey })}
                className="h-10 rounded-md border border-input bg-background px-2 text-sm"
              >
                {FONTS.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo label="Títulos">
              <select
                aria-label="Tipo de letra dos títulos"
                value={theme.headingFont}
                onChange={(e) => patch({ headingFont: e.target.value as FontKey })}
                className="h-10 rounded-md border border-input bg-background px-2 text-sm"
              >
                {FONTS.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>
            </Campo>
          </Bloco>

          <Bloco title="Banner">
            <Campo label="Imagem (link)">
              <Input
                type="url"
                inputMode="url"
                value={theme.banner.imageUrl}
                onChange={(e) => patch({ banner: { imageUrl: e.target.value } })}
                placeholder="https://…/banner.jpg"
              />
            </Campo>
            <Campo label="Título">
              <Input value={theme.banner.title} onChange={(e) => patch({ banner: { title: e.target.value } })} />
            </Campo>
            <Campo label="Subtítulo">
              <Textarea rows={2} value={theme.banner.subtitle} onChange={(e) => patch({ banner: { subtitle: e.target.value } })} />
            </Campo>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo label="Texto do botão">
                <Input value={theme.banner.ctaText} onChange={(e) => patch({ banner: { ctaText: e.target.value } })} />
              </Campo>
              <Campo label="Link do botão">
                <Input
                  type="url"
                  inputMode="url"
                  value={theme.banner.ctaLink}
                  onChange={(e) => patch({ banner: { ctaLink: e.target.value } })}
                  placeholder="Vazio = WhatsApp"
                />
              </Campo>
            </div>
          </Bloco>

          <Bloco title="Produtos">
            <Campo label="Produtos por linha (computador)">
              <select
                aria-label="Produtos por linha"
                value={theme.products.perRow}
                onChange={(e) => patch({ products: { perRow: Number(e.target.value) as 2 | 3 | 4 | 5 } })}
                className="h-10 rounded-md border border-input bg-background px-2 text-sm"
              >
                {[2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} produtos
                  </option>
                ))}
              </select>
            </Campo>
            <Campo label="Ordem dos produtos">
              <select
                aria-label="Ordem dos produtos"
                value={theme.products.order}
                onChange={(e) => patch({ products: { order: e.target.value as StoreTheme["products"]["order"] } })}
                className="h-10 rounded-md border border-input bg-background px-2 text-sm"
              >
                <option value="recentes">Mais recentes</option>
                <option value="nome">Nome (A–Z)</option>
                <option value="preco-asc">Preço: menor</option>
                <option value="preco-desc">Preço: maior</option>
              </select>
            </Campo>
            {(
              [
                ["showOldPrice", "Mostrar preço antigo"],
                ["showDiscount", "Mostrar desconto"],
                ["showStock", "Mostrar estoque"],
                ["showBadges", "Mostrar selos"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                <span className="text-sm">{label}</span>
                <Switch checked={theme.products[key]} onCheckedChange={(v) => patch({ products: { [key]: v } })} />
              </label>
            ))}
          </Bloco>

          <Bloco title="Categorias">
            <label className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
              <span className="text-sm">Mostrar categorias na loja</span>
              <Switch checked={theme.categories.show} onCheckedChange={(v) => patch({ categories: { show: v } })} />
            </label>
            {categorias.length ? (
              <div className="grid gap-1.5">
                <p className="text-xs text-muted-foreground">Categorias em destaque (aparecem primeiro):</p>
                <div className="flex flex-wrap gap-2">
                  {categorias.map((c) => {
                    const on = theme.categories.featured.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          setTheme((t) => ({
                            ...t,
                            categories: {
                              ...t.categories,
                              featured: on
                                ? t.categories.featured.filter((x) => x !== c)
                                : [...t.categories.featured, c],
                            },
                          }))
                        }
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                          on ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Ainda não há categorias. Escreva uma categoria ao criar cada produto.
              </p>
            )}
          </Bloco>

          <Bloco title="WhatsApp">
            <Campo label="Número (vazio = o número da loja)">
              <Input
                inputMode="tel"
                value={theme.whatsapp.number}
                onChange={(e) => patch({ whatsapp: { number: e.target.value } })}
                placeholder={store.whatsapp}
              />
            </Campo>
            <Campo label="Mensagem inicial">
              <Textarea
                rows={2}
                value={theme.whatsapp.message}
                onChange={(e) => patch({ whatsapp: { message: e.target.value } })}
                placeholder="Olá! Vi a sua loja e gostaria de comprar…"
              />
            </Campo>
            <Campo label="Texto do botão">
              <Input
                value={theme.whatsapp.buttonText}
                onChange={(e) => patch({ whatsapp: { buttonText: e.target.value } })}
              />
            </Campo>
            <label className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
              <span className="text-sm">Botão flutuante do WhatsApp</span>
              <Switch checked={theme.whatsapp.floating} onCheckedChange={(v) => patch({ whatsapp: { floating: v } })} />
            </label>
          </Bloco>
        </div>

        <div className="grid content-start gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">Pré-visualização da loja</p>
            <div className="flex gap-1 rounded-lg bg-secondary p-1">
              {(Object.keys(DEVICES) as DeviceKey[]).map((k) => {
                const D = DEVICES[k];
                return (
                  <button
                    key={k}
                    onClick={() => setDevice(k)}
                    aria-pressed={device === k}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                      device === k ? "bg-background shadow-sm" : "text-muted-foreground"
                    }`}
                  >
                    <D.icon className="size-3.5" /> {D.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="surface overflow-hidden p-3">
            <PreviewFrame width={DEVICES[device].width} height="72vh">
              <Storefront
                store={{ ...store, logo_url: theme.logoUrl || store.logo_url }}
                products={produtos ?? []}
                theme={theme}
                templateId={templateId}
                preview
              />
            </PreviewFrame>
          </div>
        </div>
      </div>
    </div>
  );
}
