import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useMyStore } from "@/lib/useMyStore";
import { useAuth } from "@/lib/useAuth";
import { slugify } from "@/lib/vendazap";

export const Route = createFileRoute("/_authenticated/painel/loja")({
  component: MinhaLoja,
});

function MinhaLoja() {
  const { user } = useAuth();
  const { data: store, isLoading } = useMyStore();
  const qc = useQueryClient();

  const [form, setForm] = useState({
    name: "",
    slug: "",
    whatsapp: "",
    description: "",
    is_active: true,
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (store) {
      setForm({
        name: store.name,
        slug: store.slug,
        whatsapp: store.whatsapp,
        description: store.description ?? "",
        is_active: store.is_active,
      });
    }
  }, [store]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const slug = slugify(form.slug || form.name);
    if (!slug) {
      toast.error("O link da loja precisa de letras ou números.");
      return;
    }
    setBusy(true);
    const payload = {
      name: form.name.trim(),
      slug,
      whatsapp: form.whatsapp.trim(),
      description: form.description.trim() || null,
      is_active: form.is_active,
    };
    try {
      if (store) {
        const { error } = await supabase.from("stores").update(payload).eq("id", store.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("stores").insert({ ...payload, owner_id: user.id });
        if (error) throw error;
      }
      toast.success("Loja guardada.");
      qc.invalidateQueries({ queryKey: ["minha-loja"] });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Falha ao guardar";
      toast.error(msg.includes("duplicate") ? "Este link já está a ser usado por outra loja." : msg);
    } finally {
      setBusy(false);
    }
  }

  const lojaUrl = store ? `${window.location.origin}/loja/${store.slug}` : null;

  if (isLoading) {
    return <p className="py-16 text-center text-muted-foreground">A carregar…</p>;
  }

  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <div>
        <h1 className="text-2xl font-bold">Minha Loja</h1>
        <p className="text-sm text-muted-foreground">
          Estas informações aparecem na página pública da sua loja.
        </p>
      </div>

      {store && lojaUrl && (
        <div className="surface flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Link da loja
            </p>
            <p className="truncate font-semibold text-primary">{lojaUrl}</p>
          </div>
          <div className="flex gap-2">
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

      <form onSubmit={handleSave} className="surface grid gap-4 p-6">
        <div className="grid gap-1.5">
          <Label htmlFor="l-nome">Nome da loja</Label>
          <Input
            id="l-nome"
            required
            placeholder="Ex.: Moda Kiala"
            value={form.name}
            onChange={(e) =>
              setForm({ ...form, name: e.target.value, slug: store ? form.slug : slugify(e.target.value) })
            }
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="l-slug">Link da loja</Label>
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm text-muted-foreground">/loja/</span>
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
            placeholder="Ex.: 923 456 789"
            value={form.whatsapp}
            onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
          />
          <p className="text-xs text-muted-foreground">
            Os pedidos dos clientes chegam a este número.
          </p>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="l-desc">Descrição</Label>
          <Textarea
            id="l-desc"
            rows={3}
            placeholder="O que vende? Entregas? Horário?"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
          <Label htmlFor="l-ativa" className="cursor-pointer">
            Loja activa (visível ao público)
          </Label>
          <Switch
            id="l-ativa"
            checked={form.is_active}
            onCheckedChange={(v) => setForm({ ...form, is_active: v })}
          />
        </div>
        <Button type="submit" variant="hero" size="lg" disabled={busy}>
          {busy ? "A guardar…" : store ? "Guardar alterações" : "Criar loja"}
        </Button>
      </form>
    </div>
  );
}
