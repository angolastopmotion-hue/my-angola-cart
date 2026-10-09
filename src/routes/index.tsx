import { createFileRoute, Link } from "@tanstack/react-router";
import {
  MessageCircle,
  Package,
  ClipboardList,
  Users,
  Link2,
  ArrowRight,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/useAuth";
import heroImage from "@/assets/hero-vendazap.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VendaZap Brasil — Venda organizada pelo WhatsApp" },
      {
        name: "description",
        content:
          "Catálogo em R$, pedidos, clientes e entregas num só lugar. Crie o link da sua loja e receba pedidos diretamente no WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:title", content: "VendaZap Brasil — Venda organizada pelo WhatsApp" },
      {
        property: "og:description",
        content:
          "Catálogo em R$, pedidos, clientes e entregas num só lugar. O cliente escolhe, envia e o pedido chega ao seu WhatsApp.",
      },
    ],
  }),
  component: Landing,
});

const steps = [
  {
    icon: Package,
    title: "Minha Loja",
    text: "Produtos com preço em R$, estoque, fotos e promoções — sempre atualizados.",
  },
  {
    icon: ClipboardList,
    title: "Pedidos",
    text: "Novo → confirmado → pago → enviado → entregue. Nada se perde na conversa.",
  },
  {
    icon: Users,
    title: "Clientes",
    text: "Nome, telefone e histórico de compras de cada cliente da sua loja.",
  },
  {
    icon: Link2,
    title: "Link da loja",
    text: "Compartilhe /loja/minhaloja no status, bio ou grupos e venda 24 horas.",
  },
];

function HeaderActions() {
  const { session, loading } = useAuth();
  if (loading) return <div className="h-8 w-40" aria-hidden />;
  if (session) {
    return (
      <Button asChild variant="hero" size="sm">
        <Link to="/painel">Ir para o painel</Link>
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <Button asChild variant="ghost" size="sm">
        <Link to="/auth" search={{ modo: "entrar" }}>
          Entrar
        </Link>
      </Button>
      <Button asChild variant="hero" size="sm">
        <Link to="/auth" search={{ modo: "criar" }}>
          Criar loja
        </Link>
      </Button>
    </div>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <span className="font-display text-lg font-extrabold tracking-tight">
            Venda<span className="text-primary">Zap</span>
            <span className="ml-1 text-xs font-semibold text-muted-foreground">Brasil</span>
          </span>
          <HeaderActions />
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="pattern-kente absolute inset-0 opacity-70" aria-hidden />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">
                <MessageCircle className="size-3.5 text-whatsapp" /> Feito para negócios brasileiros
              </span>
              <h1 className="mt-5 text-4xl leading-[1.05] font-extrabold sm:text-5xl">
                Já vende pelo WhatsApp.{" "}
                <span className="text-gradient-hero">Agora venda organizado.</span>
              </h1>
              <p className="mt-5 max-w-lg text-base text-muted-foreground sm:text-lg">
                Catálogo, preços em R$, estoque, pedidos, clientes e entregas deixam de andar
                espalhados pelas conversas. O cliente escolhe no seu link e o pedido cai no seu
                WhatsApp — pronto para confirmar.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild variant="hero" size="xl">
                  <Link to="/auth" search={{ modo: "criar" }}>
                    Criar minha loja <ArrowRight />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="xl">
                  <Link to="/planos">Ver planos</Link>
                </Button>
              </div>
              <ul className="mt-7 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                {[
                  "Preços em reais (R$)",
                  "Pedido direto no WhatsApp",
                  "Estoque e promoções",
                  "Histórico de clientes",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="size-4 text-whatsapp" /> {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative">
              <div className="surface overflow-hidden">
                <img
                  src={heroImage}
                  alt="Empreendedora atendendo um cliente pelo WhatsApp na sua loja"
                  width={1280}
                  height={1600}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="surface absolute -bottom-5 left-4 flex items-center gap-3 px-4 py-3 sm:left-8">
                <span className="grid size-9 place-items-center rounded-lg bg-whatsapp text-whatsapp-foreground">
                  <MessageCircle className="size-4" />
                </span>
                <div className="text-xs">
                  <p className="font-semibold">Novo pedido #128</p>
                  <p className="text-muted-foreground">R$ 189,90 · aguardando confirmação</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-bold sm:text-3xl">Tudo no mesmo lugar</h2>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Quatro áreas simples que substituem cadernos, capturas de tela e mensagens perdidas.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <div key={s.title} className="surface p-5">
                <span className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <s.icon className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-bold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20">
          <div className="gradient-ink relative overflow-hidden rounded-3xl px-6 py-12 text-center sm:px-12">
            <div className="pattern-kente absolute inset-0 opacity-40" aria-hidden />
            <div className="relative">
              <h2 className="text-2xl font-bold text-primary-foreground sm:text-3xl">
                Seu link, suas vendas
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-sm text-primary-foreground/80 sm:text-base">
                Cada loja recebe um endereço próprio. O cliente abre, escolhe o produto, coloca a
                quantidade e envia — o pedido chega ao seu WhatsApp em segundos.
              </p>
              <p className="mt-5 inline-block rounded-lg bg-background/10 px-4 py-2 font-mono text-sm text-accent">
                vendazap.com.br/loja/minhaloja
              </p>
              <div className="mt-7">
                <Button asChild variant="gold" size="xl">
                  <Link to="/auth" search={{ modo: "criar" }}>
                    Começar agora <ArrowRight />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="mx-auto max-w-6xl px-4 text-sm text-muted-foreground">
          VendaZap Brasil · vendas pelo WhatsApp, sem confusão.
        </div>
      </footer>
    </div>
  );
}
