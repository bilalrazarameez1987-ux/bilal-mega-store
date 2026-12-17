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
    tag: "Watches",
    title: "Watches that define your moment.",
    description:
      "Elegant timepieces for every occasion, crafted to add style and confidence to your day.",
    ctaLabel: "Shop watches",
    href: "/watches",
    image: "/images/banners/watches-men.jpg",
    icon: "⌚",
    gradientA: "#4a3617",
    gradientB: "#15110a",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "slot-2",
    slot: 2,
    enabled: true,
    tag: "Clothes",
    title: "Style that feels made for you.",
    description:
      "Discover comfortable, graceful clothing designed to elevate your everyday and festive looks.",
    ctaLabel: "Shop clothes",
    href: "/clothes",
    image: "/images/banners/ladies-suits.jpg",
    icon: "👗",
    gradientA: "#5c2a3a",
    gradientB: "#1d1015",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "slot-3",
    slot: 3,
    enabled: true,
    tag: "Rings",
    title: "Rings that shine with meaning.",
    description:
      "Beautiful designs that add a touch of elegance, perfect for gifting or personal style.",
    ctaLabel: "Shop rings",
    href: "/rings",
    image: "/images/banners/rings.jpg",
    icon: "💍",
    gradientA: "#513d5e",
    gradientB: "#17121d",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "slot-4",
    slot: 4,
    enabled: true,
    tag: "Shoes",
    title: "Step out in comfort and style.",
    description:
      "Find footwear that pairs everyday ease with a polished look for every step.",
    ctaLabel: "Shop shoes",
    href: "/shoes",
    image: "/images/banners/shoes-men.jpg",
    icon: "👟",
    gradientA: "#24384d",
    gradientB: "#10151b",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "slot-5",
    slot: 5,
    enabled: true,
    tag: "Headphones",
    title: "Sound that keeps you moving.",
    description:
      "Enjoy crisp audio and comfortable listening for music, calls, and daily moments.",
    ctaLabel: "Shop headphones",
    href: "/headphones",
    image: "/images/banners/headphones.jpg",
    icon: "🎧",
    gradientA: "#23423f",
    gradientB: "#0e1716",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "slot-6",
    slot: 6,
    enabled: true,
    tag: "Attar & Perfume",
    title: "Fragrance that leaves a lasting impression.",
    description:
      "Discover rich attars and perfumes crafted to elevate your presence, every day and on special occasions.",
    ctaLabel: "Shop attar & perfume",
    href: "/attar-perfume",
    image: "/images/banners/attar-perfume-banner.webp",
    icon: "🧴",
    gradientA: "#5a3a22",
    gradientB: "#1a120b",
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
  { value: "/attar-perfume", label: "Attar & Perfume" },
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
