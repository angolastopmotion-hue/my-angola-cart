import { createFileRoute } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlanCards } from "@/components/PlanCards";
import { PLAN_LABEL, daysLeft, useMyPlan } from "@/lib/plans";
import { planCheckoutLink } from "@/lib/planRules";

export const Route = createFileRoute("/_authenticated/painel/assinatura")({
  component: AssinaturaPage,
});

function AssinaturaPage() {
  const { sub, plan, loading } = useMyPlan();
  const remaining = plan !== "gratis" ? daysLeft(sub?.current_period_end) : null;

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">Assinatura</h1>
        <p className="text-sm text-muted-foreground">Compare os recursos e escolha o plano adequado à sua loja.</p>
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
        {remaining !== null && (
          <p className="text-sm text-muted-foreground">
            {remaining > 0 ? `${remaining} dia(s) restante(s)` : "Vigência encerrada"}
          </p>
        )}
      </div>

      <PlanCards
        current={plan}
        renderAction={(p) =>
          p.code === "gratis" ? (
            <p className="text-center text-xs text-muted-foreground">Plano gratuito, sem cobrança</p>
          ) : (
            <Button asChild variant={p.code === "mensal" ? "hero" : "outline"} className="w-full">
              <a href={planCheckoutLink(p.code) ?? undefined} target="_blank" rel="noopener noreferrer">
                Assinar {p.name} pela Hotmart
              </a>
            </Button>
          )
        }
      />
      <p className="text-center text-xs text-muted-foreground">
        O pagamento é feito na Hotmart. A ativação automática do plano será conectada na próxima etapa.
      </p>
    </div>
  );
}