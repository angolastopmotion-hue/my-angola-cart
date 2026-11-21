import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { useEffect, useState } from "react";
import { AlertCircle, Loader2, MailCheck, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/useAuth";
import { forcaSenha, traduzErroAuth } from "@/lib/authErrors";
import { CreatorLogin } from "@/components/CreatorLogin";

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({
    modo: z.enum(["entrar", "criar"]).optional().default("entrar"),
  }),
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta — VendaZap Brasil" },
      {
        name: "description",
        content: "Acesse ao painel da sua loja VendaZap Brasil ou crie uma conta nova.",
      },
      { property: "og:title", content: "Entrar ou criar conta — VendaZap Brasil" },
      {
        property: "og:description",
        content: "Acesse ao painel da sua loja VendaZap Brasil ou crie uma conta nova.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

function AuthPage() {
  const { modo } = Route.useSearch();
  const navigate = useNavigate();
  const { session, loading: authLoading } = useAuth();
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmarEmail, setConfirmarEmail] = useState<string | null>(null);
  const [recuperar, setRecuperar] = useState(false);
  const isSignup = modo === "criar";
  const forca = forcaSenha(password);
  const bloqueado = busy || googleBusy;

  useEffect(() => {
    if (!authLoading && session && !creatorOpen) navigate({ to: "/painel", replace: true });
  }, [authLoading, session, navigate, creatorOpen]);

  useEffect(() => {
    setConfirmarEmail(null);
    setRecuperar(false);
    setErro(null);
  }, [modo]);

  function falhar(msg: string) {
    setErro(msg);
    toast.error(msg);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (bloqueado) return;
    const mail = email.trim().toLowerCase();
    setErro(null);
    if (!mail) {
      falhar("Escreva o seu email.");
      return;
    }
    if (!EMAIL_RE.test(mail)) {
      falhar("Endereço de email inválido. Exemplo: nome@exemplo.com");
      return;
    }
    if (!recuperar && password.length < 6) {
      falhar("A senha deve ter pelo menos 6 caracteres.");
      return;
    }
    setBusy(true);
    try {
      if (recuperar) {
        const { error } = await supabase.auth.resetPasswordForEmail(mail, {
          redirectTo: `${window.location.origin}/redefinir-senha`,
        });
        if (error) throw error;
        toast.success("Enviámos um link de recuperação para o seu email.");
        setRecuperar(false);
        return;
      }

      if (isSignup) {
        if (!forca.ok) {
          falhar("Senha fraca: use pelo menos 8 caracteres com letras e números.");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: mail,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.user && data.user.identities && data.user.identities.length === 0) {
          falhar("Já existe uma conta com este email. Tente entrar.");
          navigate({ to: "/auth", search: { modo: "entrar" }, replace: true });
          return;
        }
        if (data.session) {
          navigate({ to: "/painel", replace: true });
          return;
        }
        setConfirmarEmail(mail);
        toast.success("Conta criada! Confirme o email para continuar.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: mail,
          password,
        });
        if (error) throw error;
        navigate({ to: "/painel", replace: true });
      }
    } catch (err) {
      falhar(traduzErroAuth(err));
    } finally {
      setBusy(false);
    }
  }

  async function reenviarConfirmacao() {
    if (!confirmarEmail || bloqueado) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: confirmarEmail,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw error;
      toast.success("Email de confirmação reenviado.");
    } catch (err) {
      falhar(traduzErroAuth(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    if (bloqueado) return;
    setGoogleBusy(true);
    setErro(null);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) throw result.error;
      if (result.redirected) return;
      navigate({ to: "/painel", replace: true });
    } catch (err) {
      falhar(traduzErroAuth(err) || "Não foi possível entrar com o Google.");
    } finally {
      setGoogleBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-4">
        <Link to="/" className="font-display text-lg font-extrabold tracking-tight">
          Venda<span className="text-primary">Zap</span>
          <span className="ml-1 text-xs font-semibold text-muted-foreground">Brasil</span>
        </Link>
      </div>
      <div className="grid flex-1 place-items-center px-4 pb-16">
        <div className="surface w-full max-w-md p-6 sm:p-8">
          {confirmarEmail ? (
            <div className="text-center">
              <MailCheck className="mx-auto size-10 text-whatsapp" />
              <h1 className="mt-4 text-2xl font-bold">Confirme o seu email</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Enviámos um link para <span className="font-semibold">{confirmarEmail}</span>.
                Abra-o para ativar a conta e depois entre.
              </p>
              <div className="mt-6 grid gap-2">
                <Button
                  variant="outline"
                  onClick={reenviarConfirmacao}
                  disabled={bloqueado}
                  aria-busy={busy}
                >
                  {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  {busy ? "reenviando…" : "Reenviar email"}
                </Button>
                <Button
                  variant="hero"
                  onClick={() => {
                    setConfirmarEmail(null);
                    navigate({ to: "/auth", search: { modo: "entrar" }, replace: true });
                  }}
                >
                  Já confirmei — entrar
                </Button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold">
                {recuperar
                  ? "Recuperar senha"
                  : isSignup
                    ? "Crie a sua loja"
                    : "Bem-vindo de volta"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {recuperar
                  ? "Escreva o seu email e enviamos um link para definir uma nova senha."
                  : isSignup
                    ? "Em minutos fica com catálogo, pedidos e clientes organizados."
                    : "Entre para gerir a sua loja, pedidos e clientes."}
              </p>

              {!recuperar && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="mt-6 w-full"
                    onClick={handleGoogle}
                    disabled={bloqueado}
                    aria-busy={googleBusy}
                  >
                    {googleBusy && <Loader2 className="size-4 animate-spin" aria-hidden />}
                    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
                      <path
                        fill="currentColor"
                        d="M21.35 11.1H12v2.9h5.35c-.5 2.4-2.55 3.8-5.35 3.8a6.2 6.2 0 1 1 0-12.4c1.55 0 2.95.55 4.05 1.45l2.2-2.2A9.2 9.2 0 1 0 12 21.2c5.3 0 8.9-3.75 8.9-9.05 0-.35-.05-.7-.05-1.05z"
                      />
                    </svg>
                    {googleBusy ? "A ligar ao Google…" : "Continuar com Google"}
                  </Button>

                  <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="h-px flex-1 bg-border" /> ou com email
                    <span className="h-px flex-1 bg-border" />
                  </div>
                </>
              )}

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

                {!recuperar && (
                  <div className="grid gap-1.5">
                    <Label htmlFor="password">Senha</Label>
                    <Input
                      id="password"
                      type="password"
                      required
                      minLength={isSignup ? 8 : 6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isSignup ? "Mínimo 8 caracteres" : "A sua senha"}
                      autoComplete={isSignup ? "new-password" : "current-password"}
                    />
                    {isSignup && password && (
                      <div className="grid gap-1">
                        <div className="flex gap-1">
                          {[0, 1, 2, 3, 4].map((i) => (
                            <span
                              key={i}
                              className={`h-1 flex-1 rounded-full ${
                                i < forca.score ? "bg-primary" : "bg-border"
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Força: {forca.label} — evite senhas comuns.
                        </p>
                      </div>
                    )}
                    {!isSignup && (
                      <button
                        type="button"
                        onClick={() => setRecuperar(true)}
                        className="justify-self-end text-xs font-semibold text-primary"
                      >
                        Esqueci a senha
                      </button>
                    )}
                  </div>
                )}

                {erro && (
                  <p
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
                  >
                    <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    {erro}
                  </p>
                )}

                <Button
                  type="submit"
                  variant="hero"
                  size="lg"
                  disabled={bloqueado}
                  aria-busy={busy}
                >
                  {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  {busy
                    ? recuperar
                      ? "A enviar link…"
                      : isSignup
                        ? "A criar conta…"
                        : "entrando…"
                    : recuperar
                      ? "Enviar link"
                      : isSignup
                        ? "Criar conta"
                        : "Entrar"}
                </Button>
              </form>

              {recuperar ? (
                <p className="mt-5 text-center text-sm text-muted-foreground">
                  <button
                    type="button"
                    className="font-semibold text-primary"
                    onClick={() => setRecuperar(false)}
                  >
                    Voltar ao login
                  </button>
                </p>
              ) : (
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
              )}
            </>
          )}

          <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
            <MessageCircle className="size-3.5 text-whatsapp" />
            Os pedidos chegam diretamente ao seu WhatsApp.
          </p>
          <CreatorLogin onOpenChange={setCreatorOpen} />
        </div>
      </div>
    </div>
  );
}
