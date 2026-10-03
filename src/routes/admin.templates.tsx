import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { TEMPLATES, DEFAULT_TEMPLATE_ID } from "@/components/store/registry";
import { useDisabledTemplates } from "@/lib/useAdmin";
import { PageTitle } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/templates")({
  component: AdminTemplates,
});

function AdminTemplates() {
  const qc = useQueryClient();
  const { data: off = [] } = useDisabledTemplates();

  async function toggle(id: string, active: boolean) {
    const { error } = await supabase.from("platform_templates").upsert({ template_id: id, is_active: active });
    if (error) { toast.error(error.message); return; }
    toast.success(active ? "Template disponível para os vendedores." : "Template escondido dos vendedores.");
    qc.invalidateQueries({ queryKey: ["templates-desactivados"] });
  }

  return (
    <div>
      <PageTitle title="Templates" subtitle="Escolha que modelos os vendedores podem usar. Lojas que já usam um modelo desactivado continuam a funcionar." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((t) => {
          const ativo = !off.includes(t.id);
          return (
            <div key={t.id} className="surface flex items-start gap-3 p-4">
              <span className="mt-1 size-4 shrink-0 rounded-full" style={{ backgroundColor: t.accent }} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.ideal}</p>
              </div>
              <Switch
                aria-label={`Activar ${t.name}`}
                checked={ativo}
                disabled={t.id === DEFAULT_TEMPLATE_ID}
                onCheckedChange={(v) => toggle(t.id, v)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
