import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Link2, Loader2, Pencil, Plus, Search, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useMyStore } from "@/lib/useMyStore";
import { useMyPlan, PLAN_LABEL, productAllowance } from "@/lib/plans";
import { UpgradeNotice } from "@/components/UpgradeNotice";
import { useAuth } from "@/lib/useAuth";
import { formatKz, parseMoney } from "@/lib/vendazap";
import { ProductImage } from "@/components/ProductImage";
import { youtubeId } from "@/components/store/parts";

export const Route = createFileRoute("/_authenticated/painel/produtos")({
  component: Produtos,
});

type Product = {
  id: string;
  store_id: string;
  name: string;
  description: string | null;
  price_kz: number;
  promo_price_kz: number | null;
  stock: number;
  image_url: string | null;
  is_active: boolean;
  category: string | null;
  external_link: string | null;
  checkout_url: string | null;
  youtube_url: string | null;
};

const emptyForm = {
  name: "",
  description: "",
  price_kz: "",
  promo_price_kz: "",
  stock: "0",
  is_active: true,
  image_link: "",
  category: "",
  external_link: "",
  checkout_url: "",
  youtube_url: "",
};

const NOME_MAX = 70;
const DESC_MAX = 600;
const FORMATOS = ["image/jpeg", "image/png", "image/webp"];
const TAMANHO_MAX = 5 * 1024 * 1024;

/** Aceita qualquer plataforma de pagamento, mas só endereços http(s). */
function linkValido(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

const PAGE_SIZE = 24;
type Ordem = "recentes" | "nome" | "preco" | "estoque";

function Produtos() {
  const { data: store } = useMyStore();
  const { user } = useAuth();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<Product | null>(null);
  const [imgMode, setImgMode] = useState<"upload" | "link">("upload");
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<Ordem>("recentes");
  const [apenasActivos, setApenasActivos] = useState(false);
  const [pagina, setPagina] = useState(1);
  const { plan, features, loading: planLoading } = useMyPlan();


  const { data: produtos } = useQuery({
    queryKey: ["produtos", store?.id],
    enabled: !!store,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("store_id", store!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Product[];
    },
  });

  const listaFiltrada = useMemo(() => {
    let lista = produtos ?? [];
    const termo = busca.trim().toLowerCase();
    if (termo) {
      lista = lista.filter(
        (p) =>
          p.name.toLowerCase().includes(termo) ||
          (p.description ?? "").toLowerCase().includes(termo),
      );
    }
    if (apenasActivos) lista = lista.filter((p) => p.is_active);
    const ordenada = [...lista];
    if (ordem === "nome") ordenada.sort((a, b) => a.name.localeCompare(b.name, "pt"));
    if (ordem === "preco") ordenada.sort((a, b) => Number(a.price_kz) - Number(b.price_kz));
    if (ordem === "estoque") ordenada.sort((a, b) => b.stock - a.stock);
    return ordenada;
  }, [produtos, busca, apenasActivos, ordem]);

  const categorias = useMemo(() => {
    const set = new Set<string>();
    (produtos ?? []).forEach((p) => p.category && set.add(p.category.trim()));
    return [...set].sort((a, b) => a.localeCompare(b, "pt"));
  }, [produtos]);

  const totalPaginas = Math.max(1, Math.ceil(listaFiltrada.length / PAGE_SIZE));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visiveis = listaFiltrada.slice((paginaActual - 1) * PAGE_SIZE, paginaActual * PAGE_SIZE);

  useEffect(() => {
    setPagina(1);
  }, [busca, ordem, apenasActivos]);

  const limite = features.maxProducts;
  const allowance = productAllowance(produtos?.length ?? 0, limite);
  const noLimite = allowance.reached;

  function openNew() {
    if (planLoading || !produtos) return;
    if (noLimite) {
      toast.error(`O plano ${PLAN_LABEL[plan]} permite até ${limite} produtos. Faça upgrade para adicionar mais.`);
      return;
    }
    setEditing(null);
    setForm(emptyForm);
    setPhoto(null);
    setImgMode("upload");
    setDialogOpen(true);
  }

  function openEdit(p: Product) {
    setEditing(p);
    const externa = !!p.image_url && p.image_url.startsWith("http");
    setForm({
      name: p.name,
      description: p.description ?? "",
      price_kz: String(p.price_kz).replace(".", ","),
      promo_price_kz: p.promo_price_kz ? String(p.promo_price_kz).replace(".", ",") : "",
      stock: String(p.stock),
      is_active: p.is_active,
      image_link: externa ? p.image_url! : "",
      category: p.category ?? "",
      external_link: p.external_link ?? "",
      checkout_url: p.checkout_url ?? "",
      youtube_url: p.youtube_url ?? "",
    });
    setImgMode(externa ? "link" : "upload");
    setPhoto(null);
    setDialogOpen(true);
  }

  async function resolveImage(): Promise<string | null> {
    if (imgMode === "link") {
      const link = form.image_link.trim();
      if (!link) return editing && !editing.image_url?.startsWith("http") ? editing.image_url : null;
      if (!linkValido(link)) throw new Error("Link de imagem inválido. Use um endereço que comece por https://");
      return link;
    }
    if (!photo || !user) return editing?.image_url ?? null;
    if (!FORMATOS.includes(photo.type))
      throw new Error("Formato não aceite. Use uma foto JPG, PNG ou WEBP.");
    if (photo.size > TAMANHO_MAX) throw new Error("A foto é muito grande. O limite é 5 MB.");
    const ext = photo.type === "image/png" ? "png" : photo.type === "image/webp" ? "webp" : "jpg";
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage
      .from("produtos")
      .upload(path, photo, { contentType: photo.type, cacheControl: "31536000" });
    if (error) throw error;
    return path;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!store || busy) return;
    const nome = form.name.trim();
    const descricao = form.description.trim();
    if (nome.length < 2) {
      toast.error("O nome do produto é muito curto.");
      return;
    }
    if (nome.length > NOME_MAX) {
      toast.error(`O nome deve ter no máximo ${NOME_MAX} caracteres.`);
      return;
    }
    if (descricao.length > DESC_MAX) {
      toast.error(`A descrição deve ter no máximo ${DESC_MAX} caracteres.`);
      return;
    }
    const preco = parseMoney(form.price_kz);
    const promo = form.promo_price_kz.trim() ? parseMoney(form.promo_price_kz) : null;
    const estoque = form.stock.trim() ? Number(form.stock) : 0;
    if (!Number.isFinite(preco) || preco < 0) {
      toast.error("Preço inválido. Use por exemplo 49,90.");
      return;
    }
    if (promo !== null && (!Number.isFinite(promo) || promo < 0)) {
      toast.error("Preço promocional inválido. Use por exemplo 39,90.");
      return;
    }
    if (promo !== null && promo >= preco) {
      toast.error("O preço promocional deve ser menor que o preço normal.");
      return;
    }
    if (!Number.isInteger(estoque) || estoque < 0) {
      toast.error("O estoque deve ser um número inteiro igual ou maior que zero.");
      return;
    }
    setBusy(true);
    try {
      const imageUrl = await resolveImage();
      const linkExterno = form.external_link.trim() || null;
      if (linkExterno && !linkValido(linkExterno))
        throw new Error("Link do site inválido. Use um endereço que comece por https://");
      const linkPagamento = features.checkout ? form.checkout_url.trim() || null : (editing?.checkout_url ?? null);
      if (linkPagamento && !linkValido(linkPagamento))
        throw new Error("Link de pagamento inválido. Use um endereço que comece por https://");
      const videoUrl = features.video ? form.youtube_url.trim() || null : (editing?.youtube_url ?? null);
      if (videoUrl && !youtubeId(videoUrl))
        throw new Error("Link do YouTube inválido. Copie o endereço do vídeo no YouTube.");
      const payload = {
        store_id: store.id,
        name: nome,
        description: descricao || null,
        price_kz: preco,
        promo_price_kz: promo,
        stock: estoque,
        is_active: form.is_active,
        image_url: imageUrl,
        category: form.category.trim() || null,
        external_link: linkExterno,
        checkout_url: linkPagamento,
        youtube_url: videoUrl,
      };
      if (editing) {
        const { error } = await supabase.from("products").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("products").insert(payload);
        if (error) throw error;
      }
      toast.success(editing ? "Produto atualizado." : "Produto criado.");
      setDialogOpen(false);
      qc.invalidateQueries({ queryKey: ["produtos", store.id] });
    } catch (err) {
      const msg = err instanceof Error ? err.message : (err as { message?: string })?.message ?? "Falha ao salvar";
      toast.error(
        msg.includes("LIMITE_PRODUTOS")
          ? "Você atingiu o limite de produtos do seu plano. Faça upgrade para adicionar mais."
          : msg,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!removing || !store) return;
    const { error } = await supabase.from("products").delete().eq("id", removing.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Produto removido.");
      qc.invalidateQueries({ queryKey: ["produtos", store.id] });
    }
    setRemoving(null);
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

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Produtos</h1>
          <p className="text-sm text-muted-foreground">
            {listaFiltrada.length} de {produtos?.length ?? 0} produtos
            {limite !== null && ` · limite do plano: ${limite}`}
          </p>
        </div>
        <Button variant="hero" onClick={openNew} disabled={planLoading || !produtos || noLimite} className="shrink-0">
          <Plus /> Novo produto
        </Button>
      </div>

      {allowance.warning && !noLimite && <UpgradeNotice text={`Restam ${allowance.remaining} vagas de produtos no plano ${PLAN_LABEL[plan]}. Planeje seu próximo plano antes de chegar ao limite.`} />}
      {noLimite && <UpgradeNotice text={`Você chegou ao limite de ${limite} produtos do plano ${PLAN_LABEL[plan]}.`} />}

      <div className="surface flex flex-wrap items-center gap-2 p-3">
        <div className="relative min-w-[180px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            className="pl-9"
            placeholder="Procurar produto…"
            aria-label="Procurar produto"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        <select
          aria-label="Ordenar produtos"
          value={ordem}
          onChange={(e) => setOrdem(e.target.value as Ordem)}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
        >
          <option value="recentes">Mais recentes</option>
          <option value="nome">Nome (A–Z)</option>
          <option value="preco">Preço (menor)</option>
          <option value="estoque">Estoque (maior)</option>
        </select>
        <label className="flex items-center gap-2 rounded-md border border-input px-3 py-1.5 text-sm">
          <input
            type="checkbox"
            checked={apenasActivos}
            onChange={(e) => setApenasActivos(e.target.checked)}
          />
          Só ativos
        </label>
      </div>

      {visiveis.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visiveis.map((p) => (
            <div key={p.id} className="surface flex flex-col overflow-hidden">
              <ProductImage path={p.image_url} alt={p.name} width={400} className="aspect-square w-full" />
              <div className="flex flex-1 flex-col p-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="line-clamp-2 text-sm font-semibold">{p.name}</h3>
                  {!p.is_active && (
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      inativo
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm font-semibold text-primary">
                  {formatKz(p.promo_price_kz ?? p.price_kz)}
                  {p.promo_price_kz ? (
                    <span className="ml-2 text-xs font-normal text-muted-foreground line-through">
                      {formatKz(p.price_kz)}
                    </span>
                  ) : null}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {p.stock > 0 ? `Estoque: ${p.stock}` : "Esgotado"}
                </p>
                <div className="mt-auto flex gap-1.5 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => openEdit(p)}
                    aria-label={`Editar ${p.name}`}
                  >
                    <Pencil /> Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setRemoving(p)}
                    aria-label={`Remover ${p.name}`}
                  >
                    <Trash2 className="text-destructive" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="surface p-10 text-center text-sm text-muted-foreground">
          {produtos?.length
            ? "Nenhum produto corresponde à procura."
            : "Ainda não há produtos. Adicione o primeiro."}
        </div>
      )}

      {totalPaginas > 1 && (
        <nav className="flex items-center justify-center gap-3" aria-label="Paginação de produtos">
          <Button
            variant="outline"
            size="sm"
            disabled={paginaActual <= 1}
            onClick={() => setPagina(paginaActual - 1)}
          >
            Anterior
          </Button>
          <span className="text-sm text-muted-foreground">
            Página {paginaActual} de {totalPaginas}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={paginaActual >= totalPaginas}
            onClick={() => setPagina(paginaActual + 1)}
          >
            Seguinte
          </Button>
        </nav>
      )}


      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar produto" : "Novo produto"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="p-nome">Nome</Label>
              <Input
                id="p-nome"
                required
                maxLength={NOME_MAX}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <p className="text-right text-xs text-muted-foreground">
                {form.name.length}/{NOME_MAX} caracteres
              </p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-desc">Descrição</Label>
              <Textarea
                id="p-desc"
                rows={4}
                maxLength={DESC_MAX}
                placeholder="Explique o produto: material, tamanho, cores, garantia…"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
              <p className="text-right text-xs text-muted-foreground">
                {form.description.length}/{DESC_MAX} caracteres
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="p-preco">Preço (R$)</Label>
                <Input
                  id="p-preco"
                  inputMode="decimal"
                  placeholder="0,00"
                  required
                  value={form.price_kz}
                  onChange={(e) => setForm({ ...form, price_kz: e.target.value })}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="p-promo">Promoção (R$)</Label>
                <Input
                  id="p-promo"
                  inputMode="decimal"
                  placeholder="opcional"
                  value={form.promo_price_kz}
                  onChange={(e) => setForm({ ...form, promo_price_kz: e.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-stock">Estoque</Label>
              <Input
                id="p-stock"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                required
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-categoria">Categoria</Label>
              <Input
                id="p-categoria"
                list="lista-categorias"
                placeholder="Ex.: Bebidas, Roupa, Celulares"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
              <datalist id="lista-categorias">
                {categorias.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <p className="text-xs text-muted-foreground">
                Ajuda os clientes a encontrar os produtos na loja.
              </p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-site">Link do site (opcional)</Label>
              <Input
                id="p-site"
                type="url"
                inputMode="url"
                placeholder="https://exemplo.com/pagina-do-produto"
                value={form.external_link}
                onChange={(e) => setForm({ ...form, external_link: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                O cliente vê um botão para abrir esta página com mais informação.
              </p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-checkout">Link de pagamento (opcional)</Label>
              {!features.checkout && <UpgradeNotice text="Botão de pagamento externo disponível nos planos Mensal e Anual." />}
              <Input
                id="p-checkout"
                disabled={!features.checkout}
                type="url"
                inputMode="url"
                placeholder="https://…"
                value={form.checkout_url}
                onChange={(e) => setForm({ ...form, checkout_url: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                Qualquer plataforma de pagamento. O cliente vê o botão “Comprar agora”.
              </p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-video">Vídeo do YouTube (opcional)</Label>
              {!features.video && <UpgradeNotice text="Vídeo do YouTube disponível nos planos Mensal e Anual." />}
              <Input
                id="p-video"
                disabled={!features.video}
                type="url"
                inputMode="url"
                placeholder="https://www.youtube.com/watch?v=…"
                value={form.youtube_url}
                onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                O vídeo só carrega quando o cliente abre o produto, para a loja continuar rápida.
              </p>
            </div>
            <div className="grid gap-2">
              <Label>Foto do produto</Label>
              <div className="flex gap-1 rounded-lg bg-secondary p-1">
                <button
                  type="button"
                  onClick={() => setImgMode("upload")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                    imgMode === "upload" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  <ImagePlus className="size-3.5" /> Carregar ficheiro
                </button>
                <button
                  type="button"
                  onClick={() => setImgMode("link")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                    imgMode === "link" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  <Link2 className="size-3.5" /> Link da imagem
                </button>
              </div>

              {imgMode === "upload" ? (
                <>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      if (f && !FORMATOS.includes(f.type)) {
                        toast.error("Formato não aceite. Use JPG, PNG ou WEBP.");
                        setPhoto(null);
                        return;
                      }
                      if (f && f.size > TAMANHO_MAX) {
                        toast.error("A foto é muito grande. O limite é 5 MB.");
                        setPhoto(null);
                        return;
                      }
                      setPhoto(f);
                    }}
                  />
                  <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                    <Upload /> {photo ? photo.name : "Escolher foto"}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    JPG, PNG ou WEBP até 5 MB. Use fotos quadradas (1000×1000) para a loja ficar alinhada.
                  </p>
                </>
              ) : (
                <>
                  <Input
                    type="url"
                    inputMode="url"
                    placeholder="https://exemplo.com/foto.jpg"
                    aria-label="Link da imagem"
                    value={form.image_link}
                    onChange={(e) => setForm({ ...form, image_link: e.target.value })}
                  />
                  {/^https?:\/\/\S+$/i.test(form.image_link.trim()) && (
                    <img
                      src={form.image_link.trim()}
                      alt="Pré-visualização da imagem"
                      loading="lazy"
                      className="h-28 w-28 rounded-lg border border-border object-cover"
                    />
                  )}
                </>
              )}
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
              <Label htmlFor="p-ativo" className="cursor-pointer">
                Ativo na loja
              </Label>
              <Switch
                id="p-ativo"
                checked={form.is_active}
                onCheckedChange={(v) => setForm({ ...form, is_active: v })}
              />
            </div>
            <Button type="submit" variant="hero" disabled={busy} aria-busy={busy}>
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {busy ? "salvando…" : "Salvar"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover produto?</AlertDialogTitle>
            <AlertDialogDescription>
              “{removing?.name}” será removido da loja. Esta acção não pode ser anulada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
