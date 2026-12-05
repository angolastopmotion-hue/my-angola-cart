import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PlanCards } from "@/components/PlanCards";
import { planCheckoutLink } from "@/lib/planRules";

export const Route = createFileRoute("/planos")({
  component: PlanosPage,
  head: () => ({
    meta: [
      { title: "Planos e preços — VendaZap Brasil" },
      {
        name: "description",
        content: "Planos Semanal R$ 10,90, Mensal R$ 50,90 e Anual R$ 400. Loja online com pedidos no WhatsApp, modelos premium e mais.",
      },
      { property: "og:title", content: "Planos e preços — VendaZap Brasil" },
      { property: "og:description", content: "Escolha o plano ideal e venda pelo WhatsApp com uma loja online profissional." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function PlanosPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link to="/" className="font-display text-lg font-extrabold tracking-tight">
            Venda<span className="text-primary">Zap</span>
          </Link>
          <Button asChild variant="hero" size="sm">
            <Link to="/auth" search={{ modo: "criar" }}>Criar minha loja</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Planos para vender mais pelo WhatsApp</h1>
          <p className="mt-3 text-muted-foreground">
            Comece com o plano gratuito e escolha outro quando precisar de mais recursos.
          </p>
        </div>
        <PlanCards
          renderAction={(p) => (
            p.code === "gratis" ? (
              <Button asChild variant="outline" className="w-full">
                <Link to="/auth" search={{ modo: "criar" }}>Criar loja grátis</Link>
              </Button>
            ) : (
              <Button asChild variant={p.code === "mensal" ? "hero" : "outline"} className="w-full">
                <a href={planCheckoutLink(p.code) ?? undefined} target="_blank" rel="noopener noreferrer">
                  Assinar {p.name} pela Hotmart
                </a>
              </Button>
            )
          )}
        />
        <p className="mt-8 text-center text-xs text-muted-foreground">
          O pagamento abre a página segura da Hotmart. A ativação automática do plano será conectada na próxima etapa.
        </p>
      </main>
    </div>
  );
}
