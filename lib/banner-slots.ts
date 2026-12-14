export type BannerSlot = {
  id: string;
  slot: number;
  enabled: boolean;
  tag: string;
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
  image: string;
  icon: string;
  gradientA: string;
  gradientB: string;
  updatedAt: string;
};

export type BannerSlotInput = Omit<BannerSlot, "updatedAt">;

export const DEFAULT_BANNER_SLOTS: BannerSlot[] = [
  {
    id: "slot-1",
    slot: 1,
    enabled: true,
    tag: "New arrivals",
    title: "Ladies suits, tailored to impress.",
    description:
      "Unstitched and ready-to-wear suits in breathable fabrics, finished with the little details that feel special.",
    ctaLabel: "Shop clothes",
    href: "/clothes",
    image: "/images/banners/ladies-suits.jpg",
    icon: "👗",
    gradientA: "#5c2a3a",
    gradientB: "#1d1015",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "slot-2",
    slot: 2,
    enabled: true,
    tag: "Signature collection",
    title: "Watches that make every moment count.",
    description:
      "Beautifully crafted couple watches with day & date displays and diamond-cut details — delivered across Pakistan.",
    ctaLabel: "Shop watches",
    href: "/watches",
    image: "/images/banners/watches.jpg",
    icon: "⌚",
    gradientA: "#4a3617",
    gradientB: "#15110a",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "slot-3",
    slot: 3,
    enabled: true,
    tag: "Step up",
    title: "Shoes for every step you take.",
    description:
      "Comfort-first styles with premium finishes, from everyday flats to occasion-ready heels.",
    ctaLabel: "Shop shoes",
    href: "/shoes",
    image: "/images/banners/shoes.jpg",
    icon: "👟",
    gradientA: "#24384d",
    gradientB: "#10151b",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "slot-4",
    slot: 4,
    enabled: true,
    tag: "A little sparkle",
    title: "Rings that say it beautifully.",
    description:
      "Delicate everyday bands and statement stones, gift-boxed and ready to celebrate the moment.",
    ctaLabel: "Shop rings",
    href: "/rings",
    image: "/images/banners/rings.jpg",
    icon: "💍",
    gradientA: "#513d5e",
    gradientB: "#17121d",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "slot-5",
    slot: 5,
    enabled: true,
    tag: "Sound & style",
    title: "Headphones made for your soundtrack.",
    description:
      "Crisp audio and all-day comfort, whether you are commuting, working or simply unwinding.",
    ctaLabel: "Shop headphones",
    href: "/headphones",
    image: "/images/banners/headphones.jpg",
    icon: "🎧",
    gradientA: "#23423f",
    gradientB: "#0e1716",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

export const BANNER_LINK_OPTIONS = [
  { value: "/", label: "Home" },
  { value: "/watches", label: "Watches" },
  { value: "/rings", label: "Rings" },
  { value: "/headphones", label: "Headphones" },
  { value: "/clothes", label: "Clothes" },
  { value: "/shoes", label: "Shoes" },
  { value: "#categories", label: "Categories section" },
  { value: "#contact", label: "Contact section" },
] as const;

function asText(value: unknown, fallback: string, max: number): string {
  if (typeof value !== "string") return fallback;
  const text = value.trim().slice(0, max);
  return text || fallback;
}

function asOptionalText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export function normalizeBannerSlot(value: unknown, fallback: BannerSlot): BannerSlot {
  if (typeof value !== "object" || value === null) return { ...fallback };
  const item = value as Record<string, unknown>;
  const slotNum =
    typeof item.slot === "number" && Number.isFinite(item.slot)
      ? Math.max(1, Math.floor(item.slot))
      : fallback.slot;

  return {
    id: asText(item.id, fallback.id, 80),
    slot: slotNum,
    enabled: typeof item.enabled === "boolean" ? item.enabled : fallback.enabled,
    tag: asText(item.tag, fallback.tag, 80),
    title: asText(item.title, fallback.title, 160),
    description: asText(item.description, fallback.description, 500),
    ctaLabel: asText(item.ctaLabel, fallback.ctaLabel, 60),
    href: asText(item.href, fallback.href, 300),
    image: asOptionalText(item.image, 2_000_000) || fallback.image,
    icon: asText(item.icon, fallback.icon, 8),
    gradientA: asText(item.gradientA, fallback.gradientA, 20),
    gradientB: asText(item.gradientB, fallback.gradientB, 20),
    updatedAt:
      typeof item.updatedAt === "string" && item.updatedAt
        ? item.updatedAt
        : new Date().toISOString(),
  };
}

export function getDefaultBannerSlots(): BannerSlot[] {
  return DEFAULT_BANNER_SLOTS.map((slot) => ({ ...slot }));
}
