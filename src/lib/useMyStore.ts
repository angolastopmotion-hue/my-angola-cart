import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/useAuth";

export type Store = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  whatsapp: string;
  description: string | null;
  is_active: boolean;
  logo_url: string | null;
  slogan: string | null;
  template: string | null;
  theme: unknown;
  draft_template: string | null;
  draft_theme: unknown;
  address: string | null;
  city: string | null;
  province: string | null;
  map_url: string | null;
  latitude: number | null;
  longitude: number | null;
  opening_hours: unknown;
  location_note: string | null;
  show_location: boolean;
};

export function useMyStore() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["minha-loja", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select(
          "id, owner_id, name, slug, whatsapp, description, is_active, logo_url, slogan, template, theme, draft_template, draft_theme, address, city, province, map_url, latitude, longitude, opening_hours, location_note, show_location",
        )
        .eq("owner_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data as Store | null;
    },
  });
}

