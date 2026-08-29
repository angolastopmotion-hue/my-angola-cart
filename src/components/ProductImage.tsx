import { useQuery } from "@tanstack/react-query";
import { ImageIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

async function resolveUrl(path: string): Promise<string | null> {
  if (path.startsWith("http")) return path;
  const { data } = await supabase.storage.from("produtos").createSignedUrl(path, 60 * 60 * 24);
  return data?.signedUrl ?? null;
}

export function ProductImage({
  path,
  alt,
  className,
}: {
  path: string | null;
  alt: string;
  className?: string;
}) {
  const { data: url } = useQuery({
    queryKey: ["produto-img", path],
    queryFn: () => resolveUrl(path as string),
    enabled: !!path,
    staleTime: 1000 * 60 * 30,
  });

  if (!path || !url) {
    return (
      <div className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}>
        <ImageIcon className="size-6" aria-hidden />
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={cn("bg-muted object-cover", className)}
      onError={(e) => {
        e.currentTarget.style.visibility = "hidden";
      }}
    />
  );
}
