import { useQuery } from "@tanstack/react-query";
import { Check, Crown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatBRL } from "@/lib/vendazap";
import { cn } from "@/lib/utils";

export type PublicPlan = {
  code: string;
  name: string;
  price_kz: number;
  period: string;
  features: unknown;
};

export const PAID_PLANS = ["semanal", "mensal", "anual"];

export function usePublicPlans() {
  return useQuery({
    queryKey: ["planos-publicos"],
    staleTime: 1000 * 60 * 10,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("plans")
        .select("code, name, price_kz, period, features")
        .eq("is_active", true)
        .in("code", ["gratis", ...PAID_PLANS])
        .order("sort_order");
      if (error) throw error;
      return (data ?? []) as PublicPlan[];
    },
  });
}

export function PlanCards({
  current,
  renderAction,
}: {
  current?: string | undefined;
  renderAction: (plan: PublicPlan) => React.ReactNode;
}) {
  const { data: plans, isLoading, isError } = usePublicPlans();

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-80 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    );
  }
  if (isError || !plans?.length) {
    return <p className="text-center text-sm text-muted-foreground">Não foi possível carregar os planos. Tente novamente.</p>;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {plans.map((p) => {
        const destaque = p.code === "mensal";
        const atual = current === p.code;
        const features = Array.isArray(p.features) ? (p.features as string[]) : [];
        return (
          <article
            key={p.code}
            className={cn(
              "relative flex flex-col rounded-2xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-md",
              destaque ? "border-primary ring-2 ring-primary/30" : "border-border",
            )}
          >
            {destaque && (
              <span className="absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
                <Crown className="size-3.5" aria-hidden /> Mais escolhido
              </span>
            )}
            {p.code === "anual" && (
              <span className="absolute -top-3 right-4 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
                Melhor preço
              </span>
            )}
            <h3 className="font-display text-lg font-extrabold">{p.name}</h3>
            <p className="mt-2">
              <span className="font-display text-3xl font-extrabold">{formatBRL(p.price_kz)}</span>
              {Number(p.price_kz) > 0 && <span className="text-sm text-muted-foreground"> / {p.period}</span>}
            </p>
            {p.code === "anual" && (
              <p className="text-xs font-semibold text-primary">Equivale a {formatBRL(Number(p.price_kz) / 12)} por mês</p>
            )}
            <ul className="mt-4 grid flex-1 gap-2 text-sm">
              {features.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-whatsapp" aria-hidden /> <span>{f}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5">{atual ? <p className="text-center text-sm font-bold text-primary">Seu plano atual</p> : renderAction(p)}</div>
          </article>
        );
      })}
    </div>
  );
}
