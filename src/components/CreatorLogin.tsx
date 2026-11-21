import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { verifyCreatorCode } from "@/lib/creator.functions";
import { checkIsAdmin } from "@/lib/useAdmin";
import { supabase } from "@/integrations/supabase/client";
import { traduzErroAuth } from "@/lib/authErrors";

export function CreatorLogin({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [verified, setVerified] = useState(false);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const verify = useServerFn(verifyCreatorCode);
  const navigate = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (!verified) {
        const result = await verify({ data: { code } });
        setCode("");
        if (!result.ok) { setError("Código inválido."); return; }
        setVerified(true);
        return;
      }
      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      setPassword("");
      if (authError) throw authError;
      if (!(await checkIsAdmin())) {
        await supabase.auth.signOut();
        setError("Esta conta não tem acesso à administração.");
        return;
      }
      await navigate({ to: "/admin", replace: true });
    } catch (err) { setError(traduzErroAuth(err)); }
    finally { setBusy(false); }
  }

  return <>
    <Button variant="link" size="sm" className="mt-3 w-full text-muted-foreground" onClick={() => { setOpen(true); onOpenChange(true); }}>
      <ShieldCheck /> Acesso do criador
    </Button>
    <Dialog open={open} onOpenChange={(value) => { setOpen(value); onOpenChange(value); setVerified(false); setCode(""); setPassword(""); setError(""); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Acesso do criador</DialogTitle><DialogDescription>{verified ? "Entre com sua conta e senha para continuar." : "Informe seu código de acesso."}</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          {verified ? <>
            <div className="grid gap-2"><Label htmlFor="creator-email">Email do criador</Label><Input id="creator-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div className="grid gap-2"><Label htmlFor="creator-password">Senha da conta</Label><Input id="creator-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          </> : <div className="grid gap-2"><Label htmlFor="creator-code">Código de acesso</Label><Input id="creator-code" type="password" inputMode="numeric" autoComplete="off" required maxLength={32} value={code} onChange={(e) => setCode(e.target.value)} /></div>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} aria-busy={busy}>{busy && <Loader2 className="animate-spin" />}{verified ? "Entrar na administração" : "Continuar"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  </>;
}