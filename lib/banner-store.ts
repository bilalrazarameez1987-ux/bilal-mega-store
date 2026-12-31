import { ensureDatabase } from "./db";
import { HttpError } from "./http-error";
import {
  DEFAULT_BANNER_SLOTS,
  getDefaultBannerSlots,
  normalizeBannerSlot,
  type BannerSlot,
} from "./banner-slots";

type BannerRow = {
  id: string;
  slot: number | string;
  enabled: boolean;
  tag: string;
  title: string;
  description: string;
  cta_label: string;
  href: string;
  image: string;
  icon: string;
  gradient_a: string;
  gradient_b: string;
  updated_at: string | Date;
};

function toIso(value: string | Date): string {
  if (value instanceof Date) return value.toISOString();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function mapRow(row: BannerRow): BannerSlot {
  return {
    id: String(row.id),
    slot: Number(row.slot),
    enabled: row.enabled === true,
    tag: row.tag ?? "",
    title: row.title ?? "",
    description: row.description ?? "",
    ctaLabel: row.cta_label ?? "",
    href: row.href ?? "/",
    image: row.image ?? "",
    icon: row.icon ?? "",
    gradientA: row.gradient_a ?? "#1a1a1a",
    gradientB: row.gradient_b ?? "#000000",
    updatedAt: toIso(row.updated_at),
  };
}

const MAX_IMAGE_LENGTH = 2_000_000;

function readText(value: unknown, label: string, max: number, fallback: string): string {
  if (typeof value !== "string") {
    if (fallback) return fallback;
    return "";
  }
  const text = value.trim().slice(0, max);
  return text || fallback;
}

function parseSlotInput(value: unknown, existing: BannerSlot): BannerSlot {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new HttpError(400, "Banner slot payload must be an object.");
  }
  const item = value as Record<string, unknown>;

  const imageRaw = typeof item.image === "string" ? item.image.trim() : existing.image;
  const existingImage = (existing.image ?? "").trim();
  if (imageRaw.startsWith("data:") && imageRaw !== existingImage) {
    throw new HttpError(
      400,
      "Base64 image uploads are no longer supported. Please upload the image to object storage/CDN and paste an https:// image URL.",
    );
  }
  if (imageRaw.length > MAX_IMAGE_LENGTH) {
    throw new HttpError(
      400,
      imageRaw.startsWith("data:")
        ? "Image is too large. Please upload a smaller image."
        : "Image URL is too long. Please use a shorter image URL.",
    );
  }

  const href = readText(item.href ?? existing.href, "Link", 300, existing.href);
  const safeHref =
    href.startsWith("/") || href.startsWith("http://") || href.startsWith("https://") || href.startsWith("#")
      ? href
      : `/${href}`;

  return normalizeBannerSlot(
    {
      id: existing.id,
      slot: existing.slot,
      enabled: typeof item.enabled === "boolean" ? item.enabled : existing.enabled,
      tag: readText(item.tag ?? existing.tag, "Tag", 80, existing.tag),
      title: readText(item.title ?? existing.title, "Title", 160, existing.title),
      description: readText(item.description ?? existing.description, "Description", 500, existing.description),
      ctaLabel: readText(item.ctaLabel ?? existing.ctaLabel, "Button label", 60, existing.ctaLabel),
      href: safeHref,
      image: imageRaw || existing.image,
      icon: readText(item.icon ?? existing.icon, "Icon", 8, existing.icon),
      gradientA: readText(item.gradientA ?? existing.gradientA, "Gradient color A", 20, existing.gradientA),
      gradientB: readText(item.gradientB ?? existing.gradientB, "Gradient color B", 20, existing.gradientB),
      updatedAt: new Date().toISOString(),
    },
    existing,
  );
}

export async function listBannerSlots(): Promise<BannerSlot[]> {
  const sql = await ensureDatabase();
  const rows = (await sql`
    SELECT id, slot, enabled, tag, title, description, cta_label, href,
           image, icon, gradient_a, gradient_b, updated_at
    FROM banner_slots
    ORDER BY slot ASC, id ASC
  `) as BannerRow[];

  if (rows.length === 0) {
    return getDefaultBannerSlots();
  }

  // Safely add any new default slots that don't exist yet (keeps existing slots unchanged).
  const existingIds = new Set(rows.map((row) => String(row.id)));
  const missingDefaults = DEFAULT_BANNER_SLOTS.filter((slot) => !existingIds.has(slot.id));

  // One-time safe refresh for the Attar & Perfume default image if it still uses our old placeholder path.
  const attarDefault = DEFAULT_BANNER_SLOTS.find((slot) => slot.id === "slot-6");
  const attarRow = rows.find((row) => String(row.id) === "slot-6");
  const shouldRefreshAttarImage =
    Boolean(attarDefault) &&
    Boolean(attarRow) &&
    (attarRow?.image === "/images/banners/attar-perfume.jpg" ||
      attarRow?.image === "/images/banners/attar-perfume.webp");

  if (missingDefaults.length > 0 || shouldRefreshAttarImage) {
    for (const slot of missingDefaults) {
      await sql`
        INSERT INTO banner_slots (
          id, slot, enabled, tag, title, description, cta_label, href,
          image, icon, gradient_a, gradient_b, updated_at
        ) VALUES (
          ${slot.id}, ${slot.slot}, ${slot.enabled}, ${slot.tag}, ${slot.title},
          ${slot.description}, ${slot.ctaLabel}, ${slot.href}, ${slot.image},
          ${slot.icon}, ${slot.gradientA}, ${slot.gradientB}, ${slot.updatedAt}
        )
        ON CONFLICT (id) DO NOTHING
      `;
    }

    if (shouldRefreshAttarImage && attarDefault) {
      await sql`
        UPDATE banner_slots
        SET image = ${attarDefault.image}, updated_at = NOW()
        WHERE id = ${attarDefault.id}
      `;
    }

    const refreshed = (await sql`
      SELECT id, slot, enabled, tag, title, description, cta_label, href,
             image, icon, gradient_a, gradient_b, updated_at
      FROM banner_slots
      ORDER BY slot ASC, id ASC
    `) as BannerRow[];
    return refreshed.map(mapRow);
  }

  return rows.map(mapRow);
}

export async function listEnabledBannerSlots(): Promise<BannerSlot[]> {
  const slots = await listBannerSlots();
  const enabled = slots.filter((slot) => slot.enabled);
  return enabled.length > 0 ? enabled : slots;
}

export async function updateBannerSlot(id: string, input: unknown): Promise<BannerSlot> {
  if (!id) throw new HttpError(400, "Slot ID is required.");
  const sql = await ensureDatabase();
  const existingRows = (await sql`
    SELECT id, slot, enabled, tag, title, description, cta_label, href,
           image, icon, gradient_a, gradient_b, updated_at
    FROM banner_slots WHERE id = ${id}
  `) as BannerRow[];
  const existingRow = existingRows[0];
  if (!existingRow) throw new HttpError(404, "Banner slot not found.");

  const next = parseSlotInput(input, mapRow(existingRow));

  const rows = (await sql`
    UPDATE banner_slots SET
      enabled = ${next.enabled},
      tag = ${next.tag},
      title = ${next.title},
      description = ${next.description},
      cta_label = ${next.ctaLabel},
      href = ${next.href},
      image = ${next.image},
      icon = ${next.icon},
      gradient_a = ${next.gradientA},
      gradient_b = ${next.gradientB},
      updated_at = NOW()
    WHERE id = ${id}
    RETURNING id, slot, enabled, tag, title, description, cta_label, href,
              image, icon, gradient_a, gradient_b, updated_at
  `) as BannerRow[];

  return mapRow(rows[0]);
}

export async function resetBannerSlots(): Promise<BannerSlot[]> {
  const sql = await ensureDatabase();
  await sql`DELETE FROM banner_slots`;
  for (const slot of DEFAULT_BANNER_SLOTS) {
    await sql`
      INSERT INTO banner_slots (
        id, slot, enabled, tag, title, description, cta_label, href,
        image, icon, gradient_a, gradient_b, updated_at
      ) VALUES (
        ${slot.id}, ${slot.slot}, ${slot.enabled}, ${slot.tag}, ${slot.title},
        ${slot.description}, ${slot.ctaLabel}, ${slot.href}, ${slot.image},
        ${slot.icon}, ${slot.gradientA}, ${slot.gradientB}, NOW()
      )
    `;
  }
  return listBannerSlots();
}
