"use client";

import { useEffect, useMemo, useState } from "react";
import { readErrorMessage } from "@/lib/http-error";
import {
  BANNER_LINK_OPTIONS,
  getDefaultBannerSlots,
  type BannerSlot,
} from "@/lib/banner-slots";

type Props = {
  onNotify: (message: string, tone?: "success" | "error") => void;
};

type SlotDraft = BannerSlot;

const MAX_BANNER_IMAGE_DATA_URL = 1_500_000;
const MAX_BANNER_IMAGE_DIMENSION = 1600;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load image."));
    image.src = src;
  });
}

async function prepareBannerImage(file: File): Promise<string> {
  if (file.size <= 700_000) {
    const dataUrl = await readFileAsDataUrl(file);
    if (dataUrl.length <= MAX_BANNER_IMAGE_DATA_URL) return dataUrl;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImageElement(objectUrl);
    let scale = Math.min(1, MAX_BANNER_IMAGE_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not process image.");
      context.fillStyle = "#111111";
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);

      for (const quality of [0.86, 0.76, 0.66, 0.56, 0.46]) {
        const webp = canvas.toDataURL("image/webp", quality);
        const encoded = webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", quality);
        if (encoded.length <= MAX_BANNER_IMAGE_DATA_URL) return encoded;
      }
      scale *= 0.72;
    }
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  throw new Error("Could not compress that banner image. Please try a smaller JPG/PNG/WebP.");
}

function moveItem<T>(items: T[], from: number, to: number): T[] {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function BannerSlotsView({ onNotify }: Props) {
  const [slots, setSlots] = useState<SlotDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const response = await fetch("/api/admin/banners", { cache: "no-store" });
        const data = (await response.json().catch(() => null)) as
          | { slots?: BannerSlot[]; error?: string }
          | null;
        if (!response.ok || !data?.slots) {
          throw new Error(data?.error || "Could not load banner slots.");
        }
        if (!cancelled) {
          setSlots([...data.slots].sort((a, b) => a.slot - b.slot));
          setError(null);
        }
      } catch (caught) {
        if (!cancelled) {
          setError(readErrorMessage(caught, "Could not load banner slots."));
          setSlots(getDefaultBannerSlots());
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const enabledCount = useMemo(() => slots.filter((s) => s.enabled).length, [slots]);

  function updateDraft(id: string, patch: Partial<SlotDraft>) {
    setSlots((current) =>
      current.map((slot) => (slot.id === id ? { ...slot, ...patch } : slot)),
    );
  }

  async function saveSlot(slot: SlotDraft) {
    try {
      setSavingId(slot.id);
      const response = await fetch(`/api/admin/banners/${encodeURIComponent(slot.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slot }),
      });
      const data = (await response.json().catch(() => null)) as
        | { slot?: BannerSlot; error?: string }
        | null;
      if (!response.ok || !data?.slot) {
        throw new Error(data?.error || "Could not save banner slot.");
      }
      setSlots((current) =>
        current.map((item) => (item.id === slot.id ? data.slot! : item)),
      );
      onNotify(`Slot ${slot.slot} saved.`);
    } catch (caught) {
      onNotify(readErrorMessage(caught, "Could not save banner slot."), "error");
    } finally {
      setSavingId(null);
    }
  }

  async function handleReset() {
    const confirmed = window.confirm(
      "Reset all homepage banner slots to the default ones? Your custom changes will be lost.",
    );
    if (!confirmed) return;
    try {
      setSavingId("reset");
      const response = await fetch("/api/admin/banners/reset", { method: "POST" });
      const data = (await response.json().catch(() => null)) as
        | { slots?: BannerSlot[]; error?: string }
        | null;
      if (!response.ok || !data?.slots) {
        throw new Error(data?.error || "Could not reset banner slots.");
      }
      setSlots([...data.slots].sort((a, b) => a.slot - b.slot));
      onNotify("Banner slots reset to defaults.");
    } catch (caught) {
      onNotify(readErrorMessage(caught, "Could not reset banner slots."), "error");
    } finally {
      setSavingId(null);
    }
  }

  async function handleImagePick(id: string, file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onNotify("Please choose an image file.", "error");
      return;
    }
    try {
      const dataUrl = await prepareBannerImage(file);
      updateDraft(id, { image: dataUrl });
    } catch (error) {
      onNotify(readErrorMessage(error, "Could not read image."), "error");
    }
  }

  function moveSlot(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= slots.length) return;
    const reordered = moveItem(slots, index, target).map((slot, i) => ({
      ...slot,
      slot: i + 1,
    }));
    setSlots(reordered);
    onNotify("Slot order changed. Save each moved slot to apply on website.");
  }

  return (
    <div className="admin-products-view">
      <div className="admin-page-head">
        <div>
          <p className="admin-eyebrow">Homepage</p>
          <h1>Banner Slots</h1>
          <p>
            Choose what shows in each homepage banner slot. Each slot controls one slide on the
            main banner.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span className="admin-results-pill">{enabledCount} active</span>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={handleReset}
            disabled={savingId !== null}
          >
            Reset defaults
          </button>
        </div>
      </div>

      {error ? <div className="admin-alert" role="alert">{error}</div> : null}

      {loading ? (
        <section className="admin-panel admin-table-panel">
          <div className="admin-empty-small">Loading banner slots...</div>
        </section>
      ) : (
        <div className="admin-banner-slots">
          {slots.map((slot, index) => (
            <section key={slot.id} className="admin-panel admin-banner-slot-card">
              <div className="admin-banner-slot-head">
                <div className="admin-banner-slot-head-left">
                  <span className="admin-banner-slot-badge">Slot {slot.slot}</span>
                  <div>
                    <h2 className="admin-banner-slot-title">{slot.title || `Banner slot ${slot.slot}`}</h2>
                    <p className="admin-banner-slot-sub">
                      {slot.enabled ? "Visible on homepage" : "Hidden from homepage"}
                    </p>
                  </div>
                </div>
                <div className="admin-banner-slot-actions">
                  <label className="admin-banner-toggle">
                    <input
                      type="checkbox"
                      checked={slot.enabled}
                      onChange={(e) => updateDraft(slot.id, { enabled: e.target.checked })}
                    />
                    <span>{slot.enabled ? "Enabled" : "Disabled"}</span>
                  </label>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => moveSlot(index, -1)}
                    disabled={index === 0 || savingId !== null}
                    aria-label={`Move slot ${slot.slot} up`}
                  >
                    Up
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => moveSlot(index, 1)}
                    disabled={index === slots.length - 1 || savingId !== null}
                    aria-label={`Move slot ${slot.slot} down`}
                  >
                    Down
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={() => saveSlot(slot)}
                    disabled={savingId !== null}
                  >
                    {savingId === slot.id ? "Saving..." : "Save slot"}
                  </button>
                </div>
              </div>

              <div className="admin-banner-slot-body">
                <div className="admin-banner-slot-preview">
                  <div
                    className="admin-banner-preview-media"
                    style={{
                      background: `linear-gradient(135deg, ${slot.gradientA}, ${slot.gradientB})`,
                    }}
                  >
                    {slot.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={slot.image} alt="" className="admin-banner-preview-img" />
                    ) : (
                      <span className="admin-banner-preview-icon">{slot.icon || "🖼️"}</span>
                    )}
                    <div className="admin-banner-preview-overlay">
                      <span className="admin-banner-preview-tag">{slot.tag || "Tag"}</span>
                      <strong>{slot.title || "Banner title"}</strong>
                      <small>{slot.ctaLabel || "Button"}</small>
                    </div>
                  </div>
                  <p className="admin-banner-preview-note">Preview (approximate)</p>
                </div>

                <div className="admin-banner-slot-form">
                  <label className="admin-field">
                    <span className="admin-label">Tag / small heading</span>
                    <input
                      className="admin-input"
                      value={slot.tag}
                      onChange={(e) => updateDraft(slot.id, { tag: e.target.value })}
                      placeholder="e.g. New arrivals"
                      maxLength={80}
                    />
                  </label>

                  <label className="admin-field">
                    <span className="admin-label">Main title</span>
                    <input
                      className="admin-input"
                      value={slot.title}
                      onChange={(e) => updateDraft(slot.id, { title: e.target.value })}
                      placeholder="Banner title"
                      maxLength={160}
                    />
                  </label>

                  <label className="admin-field admin-banner-field-full">
                    <span className="admin-label">Description</span>
                    <textarea
                      className="admin-input admin-banner-textarea"
                      value={slot.description}
                      onChange={(e) => updateDraft(slot.id, { description: e.target.value })}
                      placeholder="Short description shown on the banner"
                      maxLength={500}
                      rows={3}
                    />
                  </label>

                  <label className="admin-field">
                    <span className="admin-label">Button text</span>
                    <input
                      className="admin-input"
                      value={slot.ctaLabel}
                      onChange={(e) => updateDraft(slot.id, { ctaLabel: e.target.value })}
                      placeholder="e.g. Shop now"
                      maxLength={60}
                    />
                  </label>

                  <label className="admin-field">
                    <span className="admin-label">Button link (slot target)</span>
                    <select
                      className="admin-input"
                      value={BANNER_LINK_OPTIONS.some((o) => o.value === slot.href) ? slot.href : "__custom__"}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value !== "__custom__") updateDraft(slot.id, { href: value });
                      }}
                    >
                      {BANNER_LINK_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label} ({option.value})
                        </option>
                      ))}
                      <option value="__custom__">Custom link...</option>
                    </select>
                  </label>

                  <label className="admin-field">
                    <span className="admin-label">Custom / final link</span>
                    <input
                      className="admin-input"
                      value={slot.href}
                      onChange={(e) => updateDraft(slot.id, { href: e.target.value })}
                      placeholder="/watches or https://..."
                      maxLength={300}
                    />
                  </label>

                  <label className="admin-field">
                    <span className="admin-label">Image URL (or upload below)</span>
                    <input
                      className="admin-input"
                      value={slot.image.startsWith("data:") ? "" : slot.image}
                      onChange={(e) => updateDraft(slot.id, { image: e.target.value })}
                      placeholder="/images/banners/your-image.jpg"
                      maxLength={500}
                    />
                  </label>

                  <label className="admin-field">
                    <span className="admin-label">Upload image</span>
                    <input
                      className="admin-input"
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleImagePick(slot.id, e.target.files?.[0] ?? null)}
                    />
                  </label>

                  <label className="admin-field">
                    <span className="admin-label">Fallback icon (emoji)</span>
                    <input
                      className="admin-input"
                      value={slot.icon}
                      onChange={(e) => updateDraft(slot.id, { icon: e.target.value })}
                      placeholder="⌚"
                      maxLength={8}
                    />
                  </label>

                  <label className="admin-field">
                    <span className="admin-label">Gradient color A</span>
                    <div className="admin-banner-color-row">
                      <input
                        type="color"
                        className="admin-banner-color"
                        value={/^#[0-9a-fA-F]{6}$/.test(slot.gradientA) ? slot.gradientA : "#1a1a1a"}
                        onChange={(e) => updateDraft(slot.id, { gradientA: e.target.value })}
                      />
                      <input
                        className="admin-input"
                        value={slot.gradientA}
                        onChange={(e) => updateDraft(slot.id, { gradientA: e.target.value })}
                        placeholder="#1a1a1a"
                        maxLength={20}
                      />
                    </div>
                  </label>

                  <label className="admin-field">
                    <span className="admin-label">Gradient color B</span>
                    <div className="admin-banner-color-row">
                      <input
                        type="color"
                        className="admin-banner-color"
                        value={/^#[0-9a-fA-F]{6}$/.test(slot.gradientB) ? slot.gradientB : "#000000"}
                        onChange={(e) => updateDraft(slot.id, { gradientB: e.target.value })}
                      />
                      <input
                        className="admin-input"
                        value={slot.gradientB}
                        onChange={(e) => updateDraft(slot.id, { gradientB: e.target.value })}
                        placeholder="#000000"
                        maxLength={20}
                      />
                    </div>
                  </label>
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
