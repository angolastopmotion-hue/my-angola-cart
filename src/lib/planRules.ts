export type PlanCode = "gratis" | "trial" | "semanal" | "mensal" | "anual";

export type PlanFeatures = {
  maxProducts: number | null;
  /** Modelos permitidos; null = todos. */
  templates: string[] | null;
  customize: boolean;
  location: boolean;
  logo: boolean;
  video: boolean;
  checkout: boolean;
  removeBranding: boolean;
};

export const FREE_TEMPLATES = ["angola-market", "whatsapp-shop"];

export const PLAN_FEATURES: Record<PlanCode, PlanFeatures> = {
  gratis: { maxProducts: 10, templates: FREE_TEMPLATES, customize: false, location: false, logo: false, video: false, checkout: false, removeBranding: false },
  semanal: { maxProducts: 100, templates: null, customize: true, location: true, logo: true, video: false, checkout: false, removeBranding: false },
  mensal: { maxProducts: null, templates: null, customize: true, location: true, logo: true, video: true, checkout: true, removeBranding: true },
  anual: { maxProducts: null, templates: null, customize: true, location: true, logo: true, video: true, checkout: true, removeBranding: true },
  trial: { maxProducts: null, templates: null, customize: true, location: true, logo: true, video: true, checkout: true, removeBranding: true },
};

export const PLAN_LABEL: Record<PlanCode, string> = {
  gratis: "Grátis",
  trial: "Teste grátis",
  semanal: "Semanal",
  mensal: "Mensal",
  anual: "Anual",
};

export type Subscription = {
  id: string;
  plan_code: string;
  status: string;
  trial_ends_at: string | null;
  current_period_end: string | null;
};

/** Plano em vigor (igual à regra do banco de dados). */
export function effectivePlan(sub: Subscription | null | undefined, now = new Date()): PlanCode {
  if (!sub) return "gratis";
  if (sub.status === "ativa" && (!sub.current_period_end || new Date(sub.current_period_end) > now)) {
    return (["semanal", "mensal", "anual"].includes(sub.plan_code) ? sub.plan_code : "gratis") as PlanCode;
  }
  if (sub.status === "trial" && sub.trial_ends_at && new Date(sub.trial_ends_at) > now) return "trial";
  return "gratis";
}

export function daysLeft(date: string | null | undefined): number | null {
  if (!date) return null;
  const ms = new Date(date).getTime() - Date.now();
  return ms <= 0 ? 0 : Math.ceil(ms / 86_400_000);
}


export function templateAllowed(features: PlanFeatures, id: string) {
 return features.templates === null || features.templates.includes(id);
}
export function productAllowance(count: number, maximum: number | null) {
 const remaining = maximum === null ? null : Math.max(0, maximum - count);
 return { remaining, reached: remaining === 0, warning: maximum !== null && count >= Math.floor(maximum * 0.8) };
}
