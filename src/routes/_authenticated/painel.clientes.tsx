import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useMyStore } from "@/lib/useMyStore";
import { formatKz, waLink } from "@/lib/vendazap";

export const Route = createFileRoute("/_authenticated/painel/clientes")({
  component: Clientes,
});

type Customer = {
  id: string;
  name: string;
  phone: string;
  orders_count: number;
  total_spent_kz: number;
  created_at: string;
};

function Clientes() {
  const { data: store } = useMyStore();

  const { data: clientes } = useQuery({
    queryKey: ["clientes", store?.id],
    enabled: !!store,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("store_id", store!.id)
        .order("total_spent_kz", { ascending: false });
      if (error) throw error;
      return data as Customer[];
    },
  });

  if (!store) {
    return (
      <div className="surface mx-auto max-w-lg p-8 text-center">
        <p className="text-muted-foreground">Primeiro crie a sua loja.</p>
        <Button asChild variant="hero" className="mt-4">
          <Link to="/painel/loja">Configurar a loja</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-bold">Clientes</h1>
        <p className="text-sm text-muted-foreground">
          Clientes registados automaticamente a partir dos pedidos.
        </p>
      </div>

      {clientes?.length ? (
        <div className="surface divide-y divide-border">
          {clientes.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-semibold">{c.name}</p>
                <p className="text-xs text-muted-foreground">
                  {c.phone} · cliente desde {new Date(c.created_at).toLocaleDateString("pt-AO")}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right text-sm">
                  <p className="font-semibold">{formatKz(c.total_spent_kz)}</p>
                  <p className="text-xs text-muted-foreground">{c.orders_count} pedidos</p>
                </div>
                <Button asChild variant="whatsapp" size="sm">
                  <a
                    href={waLink(c.phone, `Olá ${c.name}, sou da loja ${store.name}.`)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle /> WhatsApp
                  </a>
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="surface p-10 text-center text-sm text-muted-foreground">
          Ainda não há clientes. Eles aparecem aqui quando fizerem pedidos na sua loja.
        </div>
      )}
    </div>
  );
}
