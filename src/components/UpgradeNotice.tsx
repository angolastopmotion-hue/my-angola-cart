import { Link } from "@tanstack/react-router";
import { Crown } from "lucide-react";

/** Aviso de recurso premium com atalho para os planos. */
export function UpgradeNotice({ text }: { text: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent/50 bg-accent/10 px-3 py-2 text-sm">
      <span className="flex min-w-0 items-center gap-2">
        <Crown className="size-4 shrink-0 text-accent-foreground" aria-hidden />
        <span>{text}</span>
      </span>
      <Link to="/painel/assinatura" className="shrink-0 text-xs font-bold text-primary underline">
        Ver planos
      </Link>
    </div>
  );
}
