import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { Package, ClipboardList, Users, Store as StoreIcon, ExternalLink, LogOut, LayoutDashboard, LayoutTemplate, Palette, ShieldCheck, Crown } from "lucide-react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useMyStore } from "@/lib/useMyStore";
import { useAuth } from "@/lib/useAuth";
import { useIsAdmin } from "@/lib/useAdmin";


export const Route = createFileRoute("/_authenticated/painel")({
  component: PainelLayout,
});

type NavItem = {
  to:
    | "/painel"
    | "/painel/produtos"
    | "/painel/pedidos"
    | "/painel/clientes"
    | "/painel/loja"
    | "/painel/templates"
    | "/painel/personalizar"
    | "/painel/assinatura";
  label: string;
  icon: typeof Package;
  end?: boolean;
};

const nav: NavItem[] = [
  { to: "/painel", label: "Resumo", icon: LayoutDashboard, end: true },
  { to: "/painel/produtos", label: "Produtos", icon: Package },
  { to: "/painel/pedidos", label: "Pedidos", icon: ClipboardList },
  { to: "/painel/clientes", label: "Clientes", icon: Users },
  { to: "/painel/loja", label: "Minha Loja", icon: StoreIcon },
  { to: "/painel/templates", label: "Templates", icon: LayoutTemplate },
  { to: "/painel/personalizar", label: "Personalizar", icon: Palette },
  { to: "/painel/assinatura", label: "Assinatura", icon: Crown },
];

function PainelLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: store } = useMyStore();
  const { user } = useAuth();
  const { isAdmin } = useIsAdmin();

  const { data: perfil } = useQuery({
    queryKey: ["meu-perfil", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const u = user!;
      const { data: existente } = await supabase.from("profiles").select("status").eq("id", u.id).maybeSingle();
      if (!existente) {
        await supabase.from("profiles").insert({
          id: u.id,
          email: u.email ?? null,
          full_name: (u.user_metadata?.["full_name"] as string | undefined) ?? (u.user_metadata?.["name"] as string | undefined) ?? null,
        });
      }
      const { data: sub } = await supabase.from("subscriptions").select("id").eq("user_id", u.id).maybeSingle();
      if (!sub) {
        const fim = new Date();
        fim.setDate(fim.getDate() + 7);
        await supabase.from("subscriptions").insert({ user_id: u.id, plan_code: "trial", status: "trial", trial_ends_at: fim.toISOString() });
      }
      return { status: existente?.status ?? "ativo" };
    },
  });

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    toast.success("Você saiu da conta.");
    navigate({ to: "/", replace: true });
  }

  if (perfil && perfil.status !== "ativo") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
        <h1 className="text-2xl font-bold">Conta {perfil.status === "suspenso" ? "suspensa" : "cancelada"}</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          O acesso ao painel está bloqueado. Fale com o suporte VendaZap para regularizar a sua conta.
        </p>
        <button onClick={handleSignOut} className="text-sm font-semibold text-primary underline">Sair</button>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/painel" className="font-display text-lg font-extrabold tracking-tight">
            Venda<span className="text-primary">Zap</span>
          </Link>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary"
              >
                <ShieldCheck className="size-3.5" /> Admin
              </Link>
            )}
            {store && (
              <Link
                to="/loja/$slug"
                params={{ slug: store.slug }}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                <ExternalLink className="size-3.5" /> /loja/{store.slug}
              </Link>
            )}
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <LogOut className="size-3.5" /> Sair
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.end === true }}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors",
              )}
              activeProps={{ className: "bg-primary/10 text-primary" }}
            >
              <item.icon className="size-4" /> {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
