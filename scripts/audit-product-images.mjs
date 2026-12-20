#!/usr/bin/env node
/**
 * Audit (and optionally backfill) product image fields in Neon/Postgres.
 *
 * SAFE BY DEFAULT: dry-run only. No DB writes unless --apply is passed.
 *
 * Usage:
 *   node --env-file=.env scripts/audit-product-images.mjs
 *   node --env-file=.env scripts/audit-product-images.mjs --apply
 *
 * Requires:
 *   DATABASE_URL
 */

import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

const APPLY = process.argv.includes("--apply");
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error("Missing DATABASE_URL. Run with: node --env-file=.env scripts/audit-product-images.mjs");
  process.exit(1);
}

const sql = neon(DATABASE_URL);
const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, "public");

function normalizeImageSrc(src) {
  const value = String(src ?? "").trim();
  if (!value) return "";
  if (value.startsWith("data:") || value.startsWith("blob:")) return value;
  if (value.startsWith("https://") || value.startsWith("http://")) return value;
  if (value.startsWith("//")) return `https:${value}`;
  if (/^[a-zA-Z]:[\\/]/.test(value) || value.startsWith("\\\\")) return "";
  const normalized = value.replace(/\\/g, "/").replace(/^\.\/+/, "");
  if (normalized.startsWith("/")) return normalized;
  if (normalized.startsWith("public/")) return `/${normalized.slice("public/".length)}`;
  if (normalized.startsWith("images/")) return `/${normalized}`;
  if (!normalized.includes("/")) return `/images/${normalized}`;
  return `/${normalized.replace(/^\/+/, "")}`;
}

function localPublicFileExists(urlPath) {
  if (!urlPath.startsWith("/")) return false;
  const rel = urlPath.replace(/^\/+/, "");
  const full = path.join(PUBLIC_DIR, rel);
  return fs.existsSync(full) && fs.statSync(full).isFile();
}

function classify(image) {
  const raw = String(image ?? "");
  const trimmed = raw.trim();
  const normalized = normalizeImageSrc(trimmed);

  if (!trimmed) return { status: "missing", normalized, reason: "empty/null" };
  if (/^[a-zA-Z]:[\\/]/.test(trimmed) || trimmed.startsWith("\\\\")) {
    return { status: "broken", normalized: "", reason: "local-disk-path" };
  }
  if (trimmed.startsWith("data:")) return { status: "ok-data-url", normalized, reason: "embedded data URL" };
  if (trimmed.startsWith("http://")) return { status: "warn-http", normalized, reason: "http URL (prefer https)" };
  if (trimmed.startsWith("https://")) return { status: "ok-remote", normalized, reason: "remote https URL" };
  if (normalized.startsWith("/")) {
    if (localPublicFileExists(normalized)) return { status: "ok-local", normalized, reason: "local public asset exists" };
    return { status: "broken-local", normalized, reason: "local public asset missing" };
  }
  return { status: "broken", normalized, reason: "unrecognized format" };
}

async function main() {
  const rows = await sql`
    SELECT id, sku, name, category, price, stock, image
    FROM products
    ORDER BY created_at DESC, id ASC
  `;

  const report = [];
  const updates = [];

  for (const row of rows) {
    const before = row.image ?? "";
    const info = classify(before);
    const changed = info.normalized !== String(before ?? "").trim();

    report.push({
      id: row.id,
      sku: row.sku,
      name: row.name,
      category: row.category,
      status: info.status,
      reason: info.reason,
      before,
      normalized: info.normalized,
      willUpdate: changed && APPLY && info.normalized !== "" && info.status !== "broken-local",
    });

    // Only safe normalization updates. Never overwrite with guessed remote URLs.
    // Missing/broken-local images are left for manual review or UI fallback.
    if (changed && info.normalized && info.status !== "broken-local") {
      updates.push({ id: row.id, from: before, to: info.normalized, status: info.status });
    }
  }

  const counts = report.reduce((acc, r) => {
    acc[r.status] = (acc[r.status] || 0) + 1;
    return acc;
  }, {});

  console.log(`\nProduct image audit (${APPLY ? "APPLY" : "DRY-RUN"})`);
  console.log(`Total products: ${report.length}`);
  console.table(counts);

  for (const r of report) {
    if (r.status.startsWith("ok-")) continue;
    console.log(`- [${r.status}] ${r.name} (${r.sku || r.id}) category=${r.category}`);
    console.log(`  reason: ${r.reason}`);
    console.log(`  before: ${JSON.stringify(r.before)}`);
    console.log(`  normalized: ${JSON.stringify(r.normalized)}`);
  }

  if (!APPLY) {
    console.log("\nDry-run only. No DB changes made.");
    console.log(`Safe normalizations available: ${updates.length}`);
    console.log("Re-run with --apply to apply only safe path normalizations.");
    return;
  }

  let applied = 0;
  for (const u of updates) {
    await sql`UPDATE products SET image = ${u.to}, updated_at = NOW() WHERE id = ${u.id}`;
    applied += 1;
    console.log(`Updated ${u.id}: ${JSON.stringify(u.from)} -> ${JSON.stringify(u.to)}`);
  }

  console.log(`\nApplied ${applied} safe normalization update(s).`);
  console.log("Missing/broken images were NOT guessed. UI fallback will render for them.");
}

main().catch((error) => {
  console.error("Audit failed:", error);
  process.exit(1);
});
