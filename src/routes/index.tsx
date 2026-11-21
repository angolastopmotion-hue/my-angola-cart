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
import heroImage from "@/assets/hero-brasil.jpg";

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
        <section className="relative isolate overflow-hidden bg-ink text-hero-text">
          <img src={heroImage} alt="Empreendedora brasileira preparando um pedido em sua loja de roupas" width={1600} height={1024} fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover object-[68%_center]" />
          <div className="absolute inset-0 -z-10 bg-hero-scrim md:right-[42%]" />
          <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16 md:py-20">
            <div className="max-w-lg">
              <p className="flex items-center gap-2 text-sm font-semibold text-hero-muted"><MessageCircle className="size-4" /> Sua loja. Seu WhatsApp. Tudo organizado.</p>
              <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">VendaZap Brasil</h1>
              <p className="mt-4 text-2xl font-semibold leading-snug">Uma loja profissional para quem já vende pelo WhatsApp.</p>
              <p className="mt-4 text-base leading-relaxed text-hero-muted">Transforme fotos soltas em um catálogo, conversas em pedidos e compradores em clientes que voltam. Seu cliente escolhe com calma. Você recebe o pedido pronto para confirmar.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild variant="whatsapp" size="xl"><Link to="/auth" search={{ modo: "criar" }}>Criar minha loja <ArrowRight /></Link></Button>
                <Button asChild variant="gold" size="xl"><Link to="/planos">Conhecer os planos</Link></Button>
              </div>
              <ul className="mt-6 grid gap-2 text-sm text-hero-muted">
                {["Catálogo com fotos, preços e estoque", "Pedidos direto no seu WhatsApp", "7 dias para testar os recursos premium"].map((item) => <li key={item} className="flex items-center gap-2"><Check className="size-4 shrink-0" />{item}</li>)}
              </ul>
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

        <section className="border-y border-border bg-card">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-2">
            <div><p className="text-xs font-bold uppercase text-muted-foreground">Sem organização</p><h2 className="mt-3 text-2xl font-bold">Cada conversa pode virar uma venda perdida.</h2><ul className="mt-5 grid gap-4 text-sm text-muted-foreground">{["O cliente espera por fotos e preços enquanto procura outra loja.", "Pedidos se misturam com mensagens e ficam sem acompanhamento.", "Você repete respostas e perde tempo que poderia dedicar ao negócio.", "Sem histórico, fica mais difícil reconhecer quem já comprou."].map((text) => <li key={text} className="border-l-2 border-destructive/50 pl-4">{text}</li>)}</ul></div>
            <div><p className="text-xs font-bold uppercase text-primary">Com VendaZap</p><h2 className="mt-3 text-2xl font-bold">Uma experiência melhor para comprar. Mais clareza para vender.</h2><ul className="mt-5 grid gap-4 text-sm">{["Seu catálogo fica disponível no link da loja, mesmo fora do horário.", "Nome, quantidade e produtos chegam juntos no pedido.", "Você acompanha cada etapa: novo, confirmado, pago, enviado e entregue.", "Clientes, estoque e promoções ficam no mesmo lugar."].map((text) => <li key={text} className="flex items-start gap-3"><Check className="mt-0.5 size-4 shrink-0 text-primary" />{text}</li>)}</ul></div>
          </div>
        </section>
        <section className="mx-auto max-w-6xl px-4 py-14">
          <p className="text-xs font-bold uppercase text-primary">Feito para o comércio brasileiro</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold">Da loja de bairro à sua próxima fase.</h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">Moda, beleza, tecnologia, mercados e delivery: escolha entre dez visuais de loja, mantenha sua marca e ofereça produtos com apresentação profissional. Recursos disponíveis conforme o plano.</p>
          <div className="mt-7 flex flex-wrap gap-3"><Button asChild variant="whatsapp" size="lg"><Link to="/auth" search={{ modo: "criar" }}>Começar meu teste <ArrowRight /></Link></Button><Button asChild variant="outline" size="lg"><Link to="/planos">A partir de R$ 10,90 por semana</Link></Button></div>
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
