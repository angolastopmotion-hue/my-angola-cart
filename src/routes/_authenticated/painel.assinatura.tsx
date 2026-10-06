import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Copy, Crown, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/useAuth";
import { PLAN_LABEL, daysLeft, useMyPlan } from "@/lib/plans";
import { formatBRL, waLink } from "@/lib/vendazap";
import { PlanCards, type PublicPlan } from "@/components/PlanCards";

export const Route = createFileRoute("/_authenticated/painel/assinatura")({
  component: AssinaturaPage,
});

type PublicSettings = { pixKey?: string; pixName?: string; supportWhatsapp?: string; paymentInstructions?: string };

function AssinaturaPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { sub, plan, loading } = useMyPlan();
  const [escolhido, setEscolhido] = useState<PublicPlan | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const { data: cfg } = useQuery({
    queryKey: ["config-publica"],
    queryFn: async () => {
      const { data } = await supabase.from("platform_settings").select("value").eq("key", "publico").maybeSingle();
      return (data?.value ?? {}) as PublicSettings;
    },
  });

  const { data: pendentes } = useQuery({
    queryKey: ["meus-pagamentos", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("payments")
        .select("id, plan_code, amount_kz, status, created_at")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(10);
      return data ?? [];
    },
  });

  async function assinar(p: PublicPlan) {
    if (!user || busy) return;
    setBusy(p.code);
    const { error } = await supabase.from("payments").insert({
      user_id: user.id,
      subscription_id: sub?.id ?? null,
      plan_code: p.code,
      amount_kz: Number(p.price_kz),
      method: "pix",
      status: "pendente",
    });
    setBusy(null);
    if (error) {
      toast.error("Não foi possível registrar o pedido de assinatura. Tente novamente.");
      return;
    }
    setEscolhido(p);
    qc.invalidateQueries({ queryKey: ["meus-pagamentos"] });
  }

  const restante = plan === "trial" ? daysLeft(sub?.trial_ends_at) : plan !== "gratis" ? daysLeft(sub?.current_period_end) : null;
  const mensagem = escolhido
    ? `Olá! Paguei o plano ${escolhido.name} (${formatBRL(escolhido.price_kz)}) do VendaZap. Conta: ${user?.email}. Segue o comprovante.`
    : "";

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">Assinatura</h1>
        <p className="text-sm text-muted-foreground">Escolha o plano e libere os recursos premium da sua loja.</p>
      </div>

      <div className="surface flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Crown className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase text-muted-foreground">Plano atual</p>
            <p className="font-display text-lg font-extrabold">{loading ? "…" : PLAN_LABEL[plan]}</p>
          </div>
        </div>
        {restante !== null && (
          <p className="text-sm text-muted-foreground">
            {restante > 0 ? `${restante} dia(s) restante(s)` : "Expirado"}
          </p>
        )}
      </div>

      <PlanCards
        current={plan === "trial" ? undefined : plan}
        renderAction={(p) =>
          p.code === "gratis" ? (
            <p className="text-center text-xs text-muted-foreground">Plano básico, sempre disponível</p>
          ) : (
            <Button
              variant={p.code === "mensal" ? "hero" : "outline"}
              className="w-full"
              disabled={!!busy}
              aria-busy={busy === p.code}
              onClick={() => assinar(p)}
            >
              {busy === p.code ? "Registrando…" : `Assinar ${p.name}`}
            </Button>
          )
        }
      />

      {!!pendentes?.length && (
        <div className="surface p-4">
          <h2 className="mb-2 text-sm font-bold">Seus pagamentos</h2>
          <ul className="grid gap-1 text-sm">
            {pendentes.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2">
                <span>
                  {PLAN_LABEL[(p.plan_code ?? "gratis") as keyof typeof PLAN_LABEL] ?? p.plan_code} · {formatBRL(p.amount_kz)}
                </span>
                <span className="font-semibold capitalize">{p.status}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Dialog open={!!escolhido} onOpenChange={(o) => !o && setEscolhido(null)}>
        <DialogContent className="max-w-md">
          {escolhido && (
            <>
              <DialogHeader>
                <DialogTitle>Pagar plano {escolhido.name} via PIX</DialogTitle>
              </DialogHeader>
              <p className="text-sm">
                Valor: <strong>{formatBRL(escolhido.price_kz)}</strong>
              </p>
              {cfg?.pixKey ? (
                <div className="grid gap-2 rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground">Chave PIX{cfg.pixName ? ` (${cfg.pixName})` : ""}</p>
                  <div className="flex items-center gap-2">
                    <code className="min-w-0 flex-1 break-all text-sm font-semibold">{cfg.pixKey}</code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard.writeText(cfg.pixKey ?? "");
                        toast.success("Chave PIX copiada.");
                      }}
                    >
                      <Copy /> Copiar
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  A chave PIX será enviada pelo suporte. Fale conosco pelo WhatsApp.
                </p>
              )}
              {cfg?.paymentInstructions && (
                <p className="whitespace-pre-line text-sm text-muted-foreground">{cfg.paymentInstructions}</p>
              )}
              {cfg?.supportWhatsapp && (
                <Button asChild variant="whatsapp" className="w-full">
                  <a href={waLink(cfg.supportWhatsapp, mensagem)} target="_blank" rel="noopener noreferrer">
                    <MessageCircle /> Enviar comprovante
                  </a>
                </Button>
              )}
              <p className="text-xs text-muted-foreground">
                Seu plano é ativado assim que o pagamento for confirmado.
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
