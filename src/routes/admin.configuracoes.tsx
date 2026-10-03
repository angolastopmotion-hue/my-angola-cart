import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { PageTitle } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/configuracoes")({
  component: AdminConfig,
});

type Geral = {
  platformName: string;
  supportWhatsapp: string;
  supportEmail: string;
  defaultTrialDays: number;
  allowSignups: boolean;
  maintenanceMessage: string;
  paymentInstructions: string;
};

const DEFAULTS: Geral = {
  platformName: "VendaZap Angola",
  supportWhatsapp: "",
  supportEmail: "",
  defaultTrialDays: 14,
  allowSignups: true,
  maintenanceMessage: "",
  paymentInstructions: "",
};

function AdminConfig() {
  const qc = useQueryClient();
  const [f, setF] = useState<Geral>(DEFAULTS);
  const [busy, setBusy] = useState(false);
  const { data } = useQuery({
    queryKey: ["admin-config"],
    queryFn: async () => {
      const { data } = await supabase.from("platform_settings").select("value").eq("key", "geral").maybeSingle();
      return { ...DEFAULTS, ...((data?.value as Partial<Geral>) ?? {}) };
    },
  });
  useEffect(() => {
    if (data) setF(data);
  }, [data]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.from("platform_settings").upsert({ key: "geral", value: f });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Configurações guardadas.");
    qc.invalidateQueries({ queryKey: ["admin-config"] });
  }

  return (
    <form onSubmit={guardar} className="mx-auto grid max-w-2xl gap-4">
      <PageTitle title="Configurações" subtitle="Parâmetros gerais da plataforma" />
      <div className="surface grid gap-4 p-4 sm:p-6">
        <div className="grid gap-1.5"><Label>Nome da plataforma</Label><Input value={f.platformName} onChange={(e) => setF({ ...f, platformName: e.target.value })} /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5"><Label>WhatsApp de suporte</Label><Input value={f.supportWhatsapp} onChange={(e) => setF({ ...f, supportWhatsapp: e.target.value })} /></div>
          <div className="grid gap-1.5"><Label>Email de suporte</Label><Input type="email" value={f.supportEmail} onChange={(e) => setF({ ...f, supportEmail: e.target.value })} /></div>
        </div>
        <div className="grid gap-1.5"><Label>Dias de teste por defeito</Label><Input inputMode="numeric" value={f.defaultTrialDays} onChange={(e) => setF({ ...f, defaultTrialDays: Number(e.target.value) || 0 })} /></div>
        <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
          <Label>Permitir novos registos</Label>
          <Switch checked={f.allowSignups} onCheckedChange={(v) => setF({ ...f, allowSignups: v })} />
        </div>
        <div className="grid gap-1.5"><Label>Instruções de pagamento (Multicaixa, IBAN…)</Label><Textarea rows={3} value={f.paymentInstructions} onChange={(e) => setF({ ...f, paymentInstructions: e.target.value })} /></div>
        <div className="grid gap-1.5"><Label>Aviso geral aos vendedores</Label><Textarea rows={2} value={f.maintenanceMessage} onChange={(e) => setF({ ...f, maintenanceMessage: e.target.value })} /></div>
        <Button type="submit" variant="hero" disabled={busy}>{busy ? "A guardar…" : "Guardar configurações"}</Button>
      </div>
    </form>
  );
}
