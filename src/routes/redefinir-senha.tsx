import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { forcaSenha, traduzErroAuth } from "@/lib/authErrors";

export const Route = createFileRoute("/redefinir-senha")({
  head: () => ({
    meta: [
      { title: "Redefinir senha — VendaZap Brasil" },
      {
        name: "description",
        content: "Defina uma nova senha para a sua conta VendaZap Brasil.",
      },
      { property: "og:title", content: "Redefinir senha — VendaZap Brasil" },
      {
        property: "og:description",
        content: "Defina uma nova senha para aceder ao painel da sua loja.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [pronto, setPronto] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [busy, setBusy] = useState(false);
  const forca = forcaSenha(password);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) setPronto(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setPronto(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (password !== confirmar) {
      toast.error("As senhas não coincidem.");
      return;
    }
    if (!forca.ok) {
      toast.error("Escolha uma senha mais forte (8+ caracteres, com números).");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("Senha atualizada!");
      navigate({ to: "/painel", replace: true });
    } catch (err) {
      toast.error(traduzErroAuth(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="surface w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold">Nova senha</h1>
        {!pronto ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Abra esta página através do link enviado para o seu email. Se o link expirou,{" "}
            <Link to="/auth" search={{ modo: "entrar" }} className="font-semibold text-primary">
              peça um novo
            </Link>
            .
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="pw">Nova senha</Label>
              <Input
                id="pw"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
              {password && (
                <p className="text-xs text-muted-foreground">Força: {forca.label}</p>
              )}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="pw2">Confirmar senha</Label>
              <Input
                id="pw2"
                type="password"
                required
                value={confirmar}
                onChange={(e) => setConfirmar(e.target.value)}
                autoComplete="new-password"
              />
            </div>
            <Button type="submit" variant="hero" size="lg" disabled={busy} aria-busy={busy}>
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {busy ? "salvando…" : "Salvar senha"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
