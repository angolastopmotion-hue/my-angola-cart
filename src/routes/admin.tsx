import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  CreditCard,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Receipt,
  Settings,
  ShieldCheck,
  Store as StoreIcon,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { checkIsAdmin } from "@/lib/useAdmin";

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    const admin = await checkIsAdmin();
    if (!admin) throw redirect({ to: "/painel" });
    return { user: data.user };
  },
  component: AdminLayout,
  head: () => ({
    meta: [
      { title: "Administração — VendaZap Brasil" },
      { name: "description", content: "Painel de administração da plataforma VendaZap Brasil." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

type NavItem = {
  to:
    | "/admin"
    | "/admin/usuarios"
    | "/admin/lojas"
    | "/admin/assinaturas"
    | "/admin/pagamentos"
    | "/admin/planos"
    | "/admin/templates"
    | "/admin/configuracoes";
  label: string;
  icon: typeof Users;
  end?: boolean;
};

const nav: NavItem[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/usuarios", label: "Usuários", icon: Users },
  { to: "/admin/lojas", label: "Lojas", icon: StoreIcon },
  { to: "/admin/assinaturas", label: "Assinaturas", icon: CreditCard },
  { to: "/admin/pagamentos", label: "Pagamentos", icon: Receipt },
  { to: "/admin/planos", label: "Planos", icon: ShieldCheck },
  { to: "/admin/templates", label: "Templates", icon: LayoutTemplate },
  { to: "/admin/configuracoes", label: "Configurações", icon: Settings },
];

function AdminLayout() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  async function sair() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    toast.success("Você saiu da conta.");
    navigate({ to: "/", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/admin" className="font-display text-lg font-extrabold tracking-tight">
            Venda<span className="text-primary">Zap</span>{" "}
            <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">ADMIN</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to="/painel"
              className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              Painel do vendedor
            </Link>
            <button
              onClick={sair}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <LogOut className="size-3.5" /> Sair
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2">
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
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
