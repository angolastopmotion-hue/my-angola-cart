/** Horário, localização e mapa da loja física (Angola). */

export const ANGOLA_PROVINCES = [
  "Bengo",
  "Benguela",
  "Bié",
  "Cabinda",
  "Cuando",
  "Cuanza Norte",
  "Cuanza Sul",
  "Cubango",
  "Cunene",
  "Huambo",
  "Huíla",
  "Icolo e Bengo",
  "Luanda",
  "Lunda Norte",
  "Lunda Sul",
  "Malanje",
  "Moxico",
  "Moxico Leste",
  "Namibe",
  "Uíge",
  "Zaire",
] as const;

export type DayHours = {
  /** 0 = Domingo … 6 = Sábado */
  day: number;
  closed: boolean;
  open: string;
  close: string;
};

export const DAY_NAMES = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const DAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function defaultHours(): DayHours[] {
  return Array.from({ length: 7 }, (_, day) => ({
    day,
    closed: day === 0,
    open: "08:00",
    close: day === 6 ? "13:00" : "17:30",
  }));
}

export function normalizeHours(value: unknown): DayHours[] {
  const base = defaultHours();
  if (!Array.isArray(value)) return base;
  return base.map((d) => {
    const found = value.find(
      (v) => v && typeof v === "object" && Number((v as DayHours).day) === d.day,
    ) as Partial<DayHours> | undefined;
    if (!found) return d;
    return {
      day: d.day,
      closed: Boolean(found.closed),
      open: typeof found.open === "string" && found.open ? found.open : d.open,
      close: typeof found.close === "string" && found.close ? found.close : d.close,
    };
  });
}

export function hasHours(value: unknown): boolean {
  return Array.isArray(value) && value.length > 0;
}

function minutes(hhmm: string): number {
  const [h, m] = hhmm.split(":");
  return Number(h ?? 0) * 60 + Number(m ?? 0);
}

/** Estado actual da loja física, na hora de Angola (UTC+1). */
export function openState(hours: DayHours[], now: Date = new Date()): {
  open: boolean;
  label: string;
} {
  const luanda = new Date(now.getTime() + (60 + now.getTimezoneOffset()) * 60_000);
  const today = hours.find((h) => h.day === luanda.getDay());
  if (!today || today.closed) return { open: false, label: "Fechado hoje" };
  const cur = luanda.getHours() * 60 + luanda.getMinutes();
  const from = minutes(today.open);
  const to = minutes(today.close);
  if (cur < from) return { open: false, label: `Abre às ${today.open}` };
  if (cur > to) return { open: false, label: "Já fechou hoje" };
  return { open: true, label: `Aberto até às ${today.close}` };
}

export type StoreLocation = {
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

export function fullAddress(loc: StoreLocation): string {
  return [loc.address, loc.city, loc.province, "Angola"].filter(Boolean).join(", ");
}

/** Endereço do iframe do mapa (sem chave de API). */
export function mapEmbedUrl(loc: StoreLocation): string | null {
  const lat = loc.latitude != null ? Number(loc.latitude) : null;
  const lng = loc.longitude != null ? Number(loc.longitude) : null;
  if (lat != null && lng != null && !Number.isNaN(lat) && !Number.isNaN(lng)) {
    const d = 0.008;
    const bbox = `${lng - d}%2C${lat - d}%2C${lng + d}%2C${lat + d}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
  }
  if (loc.address || loc.city) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(fullAddress(loc))}&z=14&output=embed`;
  }
  return null;
}

/** Link para abrir direcções na aplicação de mapas do telefone. */
export function directionsUrl(loc: StoreLocation): string | null {
  if (loc.map_url && /^https?:\/\//i.test(loc.map_url.trim())) return loc.map_url.trim();
  const lat = loc.latitude != null ? Number(loc.latitude) : null;
  const lng = loc.longitude != null ? Number(loc.longitude) : null;
  if (lat != null && lng != null && !Number.isNaN(lat) && !Number.isNaN(lng)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  }
  if (loc.address || loc.city) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress(loc))}`;
  }
  return null;
}

export function hasLocationInfo(loc: StoreLocation): boolean {
  return Boolean(
    loc.show_location &&
      (loc.address || loc.city || loc.province || loc.map_url || loc.latitude != null || hasHours(loc.opening_hours)),
  );
}
