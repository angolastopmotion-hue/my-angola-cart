import { useQuery } from "@tanstack/react-query";
import { ImageIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { useState } from "react";

const DAY = 60 * 60 * 24;

async function resolveUrl(path: string, width?: number): Promise<string | null> {
  if (/^https?:\/\//i.test(path)) return path;
  const { data } = await supabase.storage
    .from("produtos")
    .createSignedUrl(
      path,
      DAY,
      width ? { transform: { width, resize: "contain", quality: 82 } } : undefined,
    );
  return data?.signedUrl ?? null;
}

/**
 * Imagem de produto com lazy loading e miniatura optimizada.
 * `width` pede ao servidor uma miniatura (mais rápido em mobile).
 */
export function ProductImage({
  path,
  alt,
  className,
  width,
  priority = false,
  style,
}: {
  path: string | null;
  alt: string;
  className?: string;
  /** Largura da miniatura pedida ao servidor (px). Omitir para tamanho original. */
  width?: number;
  priority?: boolean;
  style?: React.CSSProperties;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const { data: url } = useQuery({
    queryKey: ["produto-img", path, width ?? "full"],
    queryFn: () => resolveUrl(path as string, width),
    enabled: !!path,
    staleTime: 1000 * 60 * 30,
  });

  if (!path || !url || failedUrl === url) {
    return (
      <div
        className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}
        style={style}
        role="img"
        aria-label={`Imagem de ${alt} indisponível`}
      >
        <ImageIcon className="size-6" aria-hidden />
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
      style={style}
      className={cn("bg-muted object-contain", className)}
      onError={() => setFailedUrl(url)}
    />
  );
}

