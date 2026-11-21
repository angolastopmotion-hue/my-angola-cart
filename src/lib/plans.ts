import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/useAuth";
import { effectivePlan, PLAN_FEATURES, type Subscription, type PlanCode, type PlanFeatures } from "./planRules";
export * from "./planRules";

export function useMyPlan() {
 const { user } = useAuth();
 const [now, setNow] = useState(() => new Date());
 const q = useQuery({ queryKey: ["minha-assinatura", user?.id], enabled: !!user,
   refetchInterval: 30_000,
   queryFn: async () => {
     if (!user) return null;
     const { data, error } = await supabase.from("subscriptions").select("id, plan_code, status, trial_ends_at, current_period_end").eq("user_id", user.id).maybeSingle();
     if (error) throw error;
     return data as Subscription | null;
   }
 });
 useEffect(() => { const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer); }, []);
 const limits = useQuery({ queryKey: ["plan-limits"], refetchInterval: 30_000, queryFn: async () => {
   const { data, error } = await supabase.from("plans").select("code, max_products");
   if (error) throw error;
   return data;
 }});
 const plan = effectivePlan(q.data, now);
 const configured = limits.data?.find((row) => row.code === plan);
 const features: PlanFeatures = { ...PLAN_FEATURES[plan], ...(configured ? { maxProducts: configured.max_products } : {}) };
 return { sub: q.data ?? null, plan, features, loading: q.isLoading || limits.isLoading, error: q.error || limits.error };
}
export function storefrontFeatures(plan: PlanCode | null | undefined): PlanFeatures { return PLAN_FEATURES[plan ?? "gratis"]; }
