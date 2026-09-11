import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { Package, ClipboardList, Users, Store as StoreIcon, ExternalLink, LogOut, LayoutDashboard, LayoutTemplate, Palette } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useMyStore } from "@/lib/useMyStore";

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
    | "/painel/personalizar";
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
];

function PainelLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: store } = useMyStore();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    toast.success("Sessão terminada.");
    navigate({ to: "/", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/painel" className="font-display text-lg font-extrabold tracking-tight">
            Venda<span className="text-primary">Zap</span>
          </Link>
          <div className="flex items-center gap-2">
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
