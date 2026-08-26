import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useMyStore } from "@/lib/useMyStore";
import {
  ORDER_FLOW,
  STATUS_LABEL,
  STATUS_CLASS,
  formatKz,
  waLink,
  type OrderStatus,
} from "@/lib/vendazap";

const ALL_STATUS: OrderStatus[] = [...ORDER_FLOW, "cancelado"];
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/painel/pedidos")({
  component: Pedidos,
});

type OrderRow = {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string;
  address: string | null;
  notes: string | null;
  status: OrderStatus;
  total_kz: number;
  created_at: string;
  order_items: {
    id: string;
    product_name: string;
    unit_price_kz: number;
    quantity: number;
  }[];
};

function Pedidos() {
  const { data: store } = useMyStore();
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState<string>("todos");
  const [open, setOpen] = useState<string | null>(null);

  const { data: pedidos } = useQuery({
    queryKey: ["pedidos", store?.id],
    enabled: !!store,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("store_id", store!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as OrderRow[];
    },
  });

  async function changeStatus(o: OrderRow, status: OrderStatus) {
    if (status === o.status) return;
    const { error } = await supabase.from("orders").update({ status }).eq("id", o.id);
    if (error) toast.error(error.message);
    else {
      toast.success(`Pedido #${o.order_number} → ${STATUS_LABEL[status]}`);
      qc.invalidateQueries({ queryKey: ["pedidos", store?.id] });
    }
  }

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

  const list = (pedidos ?? []).filter((o) => filtro === "todos" || o.status === filtro);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Pedidos</h1>
          <p className="text-sm text-muted-foreground">{pedidos?.length ?? 0} pedidos no total</p>
        </div>
        <Select value={filtro} onValueChange={setFiltro}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            {ORDER_STATUS.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABEL[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {list.length ? (
        <div className="grid gap-3">
          {list.map((o) => (
            <div key={o.id} className="surface p-4">
              <button
                className="flex w-full flex-wrap items-center justify-between gap-2 text-left"
                onClick={() => setOpen(open === o.id ? null : o.id)}
              >
                <div>
                  <p className="font-semibold">
                    #{o.order_number} · {o.customer_name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(o.created_at).toLocaleString("pt-AO")} · {o.customer_phone}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold">{formatKz(o.total_kz)}</span>
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", STATUS_STYLES[o.status])}>
                    {STATUS_LABEL[o.status]}
                  </span>
                </div>
              </button>

              {open === o.id && (
                <div className="mt-4 border-t border-border pt-4">
                  <ul className="grid gap-1.5 text-sm">
                    {o.order_items.map((it) => (
                      <li key={it.id} className="flex justify-between">
                        <span>
                          {it.quantity} × {it.product_name}
                        </span>
                        <span>{formatKz(it.unit_price_kz * it.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  {o.address && (
                    <p className="mt-3 text-sm">
                      <span className="font-semibold">Entrega:</span> {o.address}
                    </p>
                  )}
                  {o.notes && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      <span className="font-semibold text-foreground">Notas:</span> {o.notes}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <Select
                      value={o.status}
                      onValueChange={(v) => changeStatus(o, v as OrderStatus)}
                    >
                      <SelectTrigger className="w-44">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ORDER_STATUS.map((s) => (
                          <SelectItem key={s} value={s}>
                            {STATUS_LABEL[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button asChild variant="whatsapp" size="sm">
                      <a href={waLink(o.customer_phone, `Olá ${o.customer_name}, sobre o pedido #${o.order_number} em ${store.name}: `)} target="_blank" rel="noreferrer">
                        <MessageCircle /> Falar com o cliente
                      </a>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="surface p-10 text-center text-sm text-muted-foreground">
          Nenhum pedido neste filtro.
        </div>
      )}
    </div>
  );
}
