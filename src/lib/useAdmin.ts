import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/useAuth";

/** Verifica no backend se a conta actual é administradora da plataforma. */
export async function checkIsAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc("is_admin");
  if (error) return false;
  return data === true;
}

export function useIsAdmin() {
  const { user, loading } = useAuth();
  const q = useQuery({
    queryKey: ["is-admin", user?.id],
    enabled: !!user,
    queryFn: checkIsAdmin,
    staleTime: 1000 * 60 * 5,
  });
  return { isAdmin: q.data === true, loading: loading || (!!user && q.isLoading) };
}

/** Lista de templates desactivados pela administração da plataforma. */
export function useDisabledTemplates() {
  return useQuery({
    queryKey: ["templates-desactivados"],
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("platform_templates")
        .select("template_id, is_active")
        .eq("is_active", false);
      if (error) return [] as string[];
      return (data ?? []).map((r) => r.template_id);
    },
  });
}
