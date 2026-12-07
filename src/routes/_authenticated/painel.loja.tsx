import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Copy, ExternalLink, ImagePlus, LayoutTemplate, MapPin, Palette, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ProductImage } from "@/components/ProductImage";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useMyStore } from "@/lib/useMyStore";
import { useAuth } from "@/lib/useAuth";
import { isValidBrPhone, slugify } from "@/lib/vendazap";
import { useMyPlan } from "@/lib/plans";
import { UpgradeNotice } from "@/components/UpgradeNotice";
import {
  BRAZIL_STATES,
  BRAZIL_STATE_NAMES,
  DAY_NAMES,
  defaultHours,
  normalizeHours,
  type DayHours,
} from "@/lib/storeLocation";

export const Route = createFileRoute("/_authenticated/painel/loja")({
  component: MinhaLoja,
});

const LOGO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];
const LOGO_MAX = 2 * 1024 * 1024;

function linkValido(url: string) {
  if (!url.trim()) return true;
  try {
    const u = new URL(url.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function MinhaLoja() {
  const { user } = useAuth();
  const { data: store, isLoading } = useMyStore();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    name: "",
    slug: "",
    whatsapp: "",
    description: "",
    is_active: true,
    logo_url: "",
    address: "",
    city: "",
    province: "",
    map_url: "",
    latitude: "",
    longitude: "",
    location_note: "",
    show_location: true,
  });
  const [hours, setHours] = useState<DayHours[]>(defaultHours());
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { features, loading: planLoading } = useMyPlan();

  useEffect(() => {
    if (store) {
      setForm({
        name: store.name,
        slug: store.slug,
        whatsapp: store.whatsapp,
        description: store.description ?? "",
        is_active: store.is_active,
        logo_url: store.logo_url ?? "",
        address: store.address ?? "",
        city: store.city ?? "",
        province: store.province ?? "",
        map_url: store.map_url ?? "",
        latitude: store.latitude != null ? String(store.latitude) : "",
        longitude: store.longitude != null ? String(store.longitude) : "",
        location_note: store.location_note ?? "",
        show_location: store.show_location !== false,
      });
      setHours(normalizeHours(store.opening_hours));
    }
  }, [store]);

  async function handleLogo(file: File) {
    if (!user) return;
    if (!LOGO_TYPES.includes(file.type)) {
      toast.error("Use uma imagem JPG, PNG, WEBP ou SVG.");
      return;
    }
    if (file.size > LOGO_MAX) {
      toast.error("A logo deve ter no máximo 2 MB.");
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "png";
      const path = `${user.id}/logo-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("produtos")
        .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
      if (error) throw error;
      setForm((f) => ({ ...f, logo_url: path }));
      toast.success("Logo carregada. Salve para publicar.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao carregar a logo");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const slug = slugify(form.slug || form.name);
    if (!slug) {
      toast.error("O link da loja precisa de letras ou números.");
      return;
    }
    if (!isValidBrPhone(form.whatsapp)) {
      toast.error("Informe um WhatsApp válido com DDD, ex.: (11) 98765-4321.");
      return;
    }
    if (!linkValido(form.map_url)) {
      toast.error("O link do mapa deve começar por http:// ou https://");
      return;
    }
    const lat = form.latitude.trim() ? Number(form.latitude.replace(",", ".")) : null;
    const lng = form.longitude.trim() ? Number(form.longitude.replace(",", ".")) : null;
    if ((lat !== null && Number.isNaN(lat)) || (lng !== null && Number.isNaN(lng))) {
      toast.error("Latitude e longitude devem ser números (ex.: -23.550520).");
      return;
    }
    if ((lat !== null && Math.abs(lat) > 90) || (lng !== null && Math.abs(lng) > 180)) {
      toast.error("Coordenadas fora do intervalo válido.");
      return;
    }
    setBusy(true);
    const payload = {
      name: form.name.trim(),
      slug,
      whatsapp: form.whatsapp.trim(),
      description: form.description.trim() || null,
      is_active: form.is_active,
      logo_url: features.logo ? form.logo_url.trim() || null : (store?.logo_url ?? null),
      address: features.location ? form.address.trim() || null : store?.address ?? null,
      city: features.location ? form.city.trim() || null : store?.city ?? null,
      province: features.location ? form.province.trim() || null : store?.province ?? null,
      map_url: features.location ? form.map_url.trim() || null : store?.map_url ?? null,
      latitude: features.location ? lat : store?.latitude ?? null,
      longitude: features.location ? lng : store?.longitude ?? null,
      location_note: features.location ? form.location_note.trim() || null : store?.location_note ?? null,
      show_location: features.location ? form.show_location : store?.show_location ?? false,
      opening_hours: (features.location ? hours : store?.opening_hours ?? []) as unknown as Exclude<Json, null>,
    };
    try {
      if (store) {
        const { error } = await supabase.from("stores").update(payload).eq("id", store.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("stores").insert({ ...payload, owner_id: user.id });
        if (error) throw error;
      }
      toast.success("Loja salva.");
      qc.invalidateQueries({ queryKey: ["minha-loja"] });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Falha ao salvar";
      toast.error(msg.includes("duplicate") ? "Este link já está a ser usado por outra loja." : msg);
    } finally {
      setBusy(false);
    }
  }

  const lojaUrl = store ? `${window.location.origin}/loja/${store.slug}` : null;

  if (isLoading) {
    return <p className="py-16 text-center text-muted-foreground">carregando…</p>;
  }

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-5">
      <div className="min-w-0">
        <h1 className="text-xl font-bold sm:text-2xl">Minha Loja</h1>
        <p className="text-sm text-muted-foreground">
          Estas informações aparecem na página pública da sua loja.
        </p>
      </div>

      {store && lojaUrl && (
        <div className="surface grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Link da loja
            </p>
            <p className="truncate text-sm font-semibold text-primary sm:text-base">{lojaUrl}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(lojaUrl);
                toast.success("Link copiado.");
              }}
            >
              <Copy /> Copiar
            </Button>
            <Button asChild variant="gold" size="sm">
              <Link to="/loja/$slug" params={{ slug: store.slug }}>
                <ExternalLink /> Abrir
              </Link>
            </Button>
          </div>
        </div>
      )}

      {store && (
        <div className="grid gap-2 sm:grid-cols-2">
          <Button asChild variant="outline" className="justify-start">
            <Link to="/painel/templates">
              <LayoutTemplate /> Escolher modelo da loja
            </Link>
          </Button>
          <Button asChild variant="outline" className="justify-start">
            <Link to="/painel/personalizar">
              <Palette /> Personalizar cores e textos
            </Link>
          </Button>
        </div>
      )}

      <form onSubmit={handleSave} className="grid gap-5">
        <div className="surface grid gap-4 p-4 sm:p-6">
          <div className="grid gap-1.5">
            <Label htmlFor="l-nome">Nome da loja</Label>
            <Input
              id="l-nome"
              required
              placeholder="Ex.: Moda Bella"
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value, slug: store ? form.slug : slugify(e.target.value) })
              }
            />
          </div>

          <fieldset disabled={!features.logo} className="grid gap-2 disabled:opacity-60">
            <Label>Logo da loja</Label>
            {!features.logo && <UpgradeNotice text="A logo da sua marca está disponível a partir do plano Semanal." />}
            <div className="flex flex-wrap items-center gap-3">
              <div className="size-20 overflow-hidden rounded-xl border border-border bg-muted">
                {form.logo_url ? (
                  <ProductImage
                    path={form.logo_url}
                    alt="Logo da loja"
                    width={200}
                    className="size-20 !object-contain"
                  />
                ) : (
                  <div className="flex size-20 items-center justify-center text-muted-foreground">
                    <ImagePlus className="size-6" aria-hidden />
                  </div>
                )}
              </div>
              <div className="grid gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleLogo(f);
                  }}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploading}
                    aria-busy={uploading}
                    onClick={() => fileRef.current?.click()}
                  >
                    <ImagePlus /> {uploading ? "carregando…" : "Carregar logo"}
                  </Button>
                  {form.logo_url && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setForm({ ...form, logo_url: "" })}
                    >
                      <Trash2 className="text-destructive" /> Remover
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  JPG, PNG, WEBP ou SVG até 2 MB. Ideal: imagem quadrada 512×512.
                </p>
              </div>
            </div>
            <Input
              placeholder="Ou cole o link da sua logo: https://…/logo.png"
              value={form.logo_url.startsWith("http") ? form.logo_url : ""}
              onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
            />
          </fieldset>

          <div className="grid gap-1.5">
            <Label htmlFor="l-slug">Link da loja</Label>
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-xs text-muted-foreground sm:text-sm">/loja/</span>
              <Input
                id="l-slug"
                required
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="l-wa">WhatsApp da loja</Label>
            <Input
              id="l-wa"
              required
              placeholder="Ex.: (11) 98765-4321"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">Os pedidos dos clientes chegam a este número.</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="l-desc">Descrição</Label>
            <Textarea
              id="l-desc"
              rows={3}
              placeholder="O que vende? Faz entregas?"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
            <Label htmlFor="l-ativa" className="cursor-pointer">
              Loja ativa (visível ao público)
            </Label>
            <Switch
              id="l-ativa"
              checked={form.is_active}
              onCheckedChange={(v) => setForm({ ...form, is_active: v })}
            />
          </div>
        </div>

        <div className="surface grid gap-4 p-4 sm:p-6">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-5 text-primary" aria-hidden />
            <div className="min-w-0">
              <h2 className="text-base font-bold">Loja física: localização e horário</h2>
              <p className="text-sm text-muted-foreground">
                Aparece na loja online com mapa e botão de rota, para o cliente visitar.
              </p>
            </div>
          </div>

          {!features.location && (
            <UpgradeNotice text="Horário, localização e mapa na loja estão disponíveis a partir do plano Semanal." />
          )}
          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
            <Label htmlFor="l-mostrar" className="cursor-pointer">
              Mostrar localização e horário na loja
            </Label>
            <Switch
              id="l-mostrar"
              disabled={!features.location}
              checked={features.location && form.show_location}
              onCheckedChange={(v) => setForm({ ...form, show_location: v })}
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="l-end">Endereço</Label>
            <Input
              id="l-end"
              placeholder="Ex.: Rua Augusta, 1200 — Consolação"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="l-cid">Cidade</Label>
              <Input
                id="l-cid"
                placeholder="Ex.: São Paulo"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="l-prov">Estado (UF)</Label>
              <select
                id="l-prov"
                value={form.province}
                onChange={(e) => setForm({ ...form, province: e.target.value })}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Escolher estado…</option>
                {BRAZIL_STATES.map((p) => (
                  <option key={p} value={p}>
                    {p} — {BRAZIL_STATE_NAMES[p]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="l-lat">Latitude (opcional)</Label>
              <Input
                id="l-lat"
                inputMode="decimal"
                placeholder="-23.550520"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="l-lng">Longitude (opcional)</Label>
              <Input
                id="l-lng"
                inputMode="decimal"
                placeholder="-46.633308"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="l-mapa">Link do mapa (opcional)</Label>
            <Input
              id="l-mapa"
              placeholder="https://maps.app.goo.gl/…"
              value={form.map_url}
              onChange={(e) => setForm({ ...form, map_url: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              Sem coordenadas, o mapa usa o endereço indicado acima.
            </p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="l-ref">Ponto de referência (opcional)</Label>
            <Input
              id="l-ref"
              placeholder="Ex.: em frente ao mercado, portão azul"
              value={form.location_note}
              onChange={(e) => setForm({ ...form, location_note: e.target.value })}
            />
          </div>

          <div className="grid gap-2">
            <Label>Horário de funcionamento</Label>
            <ul className="grid gap-2">
              {hours.map((h, i) => (
                <li
                  key={h.day}
                  className="grid gap-2 rounded-lg border border-border p-2.5 sm:grid-cols-[7rem_1fr_auto] sm:items-center"
                >
                  <span className="text-sm font-semibold">{DAY_NAMES[h.day]}</span>
                  <div className="flex items-center gap-2">
                    <Input
                      type="time"
                      aria-label={`Abertura ${DAY_NAMES[h.day]}`}
                      disabled={h.closed}
                      value={h.open}
                      onChange={(e) =>
                        setHours(hours.map((x, j) => (i === j ? { ...x, open: e.target.value } : x)))
                      }
                    />
                    <span className="text-xs text-muted-foreground">às</span>
                    <Input
                      type="time"
                      aria-label={`Fecho ${DAY_NAMES[h.day]}`}
                      disabled={h.closed}
                      value={h.close}
                      onChange={(e) =>
                        setHours(hours.map((x, j) => (i === j ? { ...x, close: e.target.value } : x)))
                      }
                    />
                  </div>
                  <label className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
                    Fechado
                    <Switch
                      aria-label={`Fechado ${DAY_NAMES[h.day]}`}
                      checked={h.closed}
                      onCheckedChange={(v) =>
                        setHours(hours.map((x, j) => (i === j ? { ...x, closed: v } : x)))
                      }
                    />
                  </label>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy || planLoading} aria-busy={busy}>
          {busy ? "salvando…" : store ? "Salvar alterações" : "Criar loja"}
        </Button>
      </form>
    </div>
  );
}
