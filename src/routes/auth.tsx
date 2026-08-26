import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/useAuth";

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({
    modo: z.enum(["entrar", "criar"]).optional().default("entrar"),
  }),
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta — VendaZap Angola" },
      {
        name: "description",
        content: "Aceda ao painel da sua loja VendaZap Angola ou crie uma conta nova.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { modo } = Route.useSearch();
  const navigate = useNavigate();
  const { session, loading: authLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const isSignup = modo === "criar";

  useEffect(() => {
    if (!authLoading && session) navigate({ to: "/painel", replace: true });
  }, [authLoading, session, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (isSignup) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success("Conta criada! Confirme o seu email e depois entre.");
        navigate({ to: "/auth", search: { modo: "entrar" }, replace: true });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/painel" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível entrar");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error("Não foi possível entrar com o Google.");
      setBusy(false);
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/painel" });
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-4">
        <Link to="/" className="font-display text-lg font-extrabold tracking-tight">
          Venda<span className="text-primary">Zap</span>
          <span className="ml-1 text-xs font-semibold text-muted-foreground">Angola</span>
        </Link>
      </div>
      <div className="grid flex-1 place-items-center px-4 pb-16">
        <div className="surface w-full max-w-md p-6 sm:p-8">
          <h1 className="text-2xl font-bold">
            {isSignup ? "Crie a sua loja" : "Bem-vindo de volta"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isSignup
              ? "Em minutos fica com catálogo, pedidos e clientes organizados."
              : "Entre para gerir a sua loja, pedidos e clientes."}
          </p>

          <Button
            type="button"
            variant="outline"
            size="lg"
            className="mt-6 w-full"
            onClick={handleGoogle}
            disabled={busy}
          >
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
              <path
                fill="currentColor"
                d="M21.35 11.1H12v2.9h5.35c-.5 2.4-2.55 3.8-5.35 3.8a6.2 6.2 0 1 1 0-12.4c1.55 0 2.95.55 4.05 1.45l2.2-2.2A9.2 9.2 0 1 0 12 21.2c5.3 0 8.9-3.75 8.9-9.05 0-.35-.05-.7-.05-1.05z"
              />
            </svg>
            Continuar com Google
          </Button>

          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> ou com email
            <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={handleSubmit} className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                autoComplete="email"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="password">Palavra-passe</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                autoComplete={isSignup ? "new-password" : "current-password"}
              />
            </div>
            <Button type="submit" variant="hero" size="lg" disabled={busy}>
              {isSignup ? "Criar conta" : "Entrar"}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            {isSignup ? "Já tem conta?" : "Ainda não tem loja?"}{" "}
            <Link
              to="/auth"
              search={{ modo: isSignup ? "entrar" : "criar" }}
              className="font-semibold text-primary"
            >
              {isSignup ? "Entrar" : "Criar loja"}
            </Link>
          </p>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
            <MessageCircle className="size-3.5 text-whatsapp" />
            Os pedidos chegam directamente ao seu WhatsApp.
          </p>
        </div>
      </div>
    </div>
  );
}
