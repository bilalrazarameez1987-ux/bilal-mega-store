import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";

/**
 * Safe, dry-run-by-default migration for legacy base64 images stored in Neon/Postgres.
 *
 * What it does:
 * - Scans `products` and `banner_slots` for rows where `image LIKE 'data:%'`.
 * - Prints row counts and total MB of base64 payload stored in DB.
 * - DOES NOT delete or overwrite anything unless `--execute` is passed AND a supported
 *   upload provider is configured.
 *
 * Usage:
 *   Dry run (safe, no writes):
 *     npx tsx scripts/migrate-base64-images.ts
 *
 *   Execute (uploads + updates image URLs):
 *     npx tsx scripts/migrate-base64-images.ts --execute
 *
 * Required env:
 *   DATABASE_URL
 *
 * Supported upload provider for --execute:
 *   Cloudinary: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
 *
 * Detected but not auto-uploaded (script exits without changes):
 *   Vercel Blob: BLOB_READ_WRITE_TOKEN
 *   S3: S3_BUCKET, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION
 */

type ImageRow = {
  id: string;
  table_name: "products" | "banner_slots";
  image: string;
  bytes: number;
};

type Provider =
  | { name: "cloudinary"; configured: true; details: string }
  | { name: "vercel-blob"; configured: true; details: string }
  | { name: "s3"; configured: true; details: string }
  | { name: "none"; configured: false; details: string };

function bytesToMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(2);
}

function hasArg(name: string): boolean {
  return process.argv.includes(name);
}

function detectProvider(): Provider {
  const cloudinary =
    Boolean(process.env.CLOUDINARY_CLOUD_NAME) &&
    Boolean(process.env.CLOUDINARY_API_KEY) &&
    Boolean(process.env.CLOUDINARY_API_SECRET);
  if (cloudinary) {
    return {
      name: "cloudinary",
      configured: true,
      details: "CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET",
    };
  }

  const vercelBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  if (vercelBlob) {
    return {
      name: "vercel-blob",
      configured: true,
      details: "BLOB_READ_WRITE_TOKEN (detected; add upload implementation before execute)",
    };
  }

  const s3 =
    Boolean(process.env.S3_BUCKET) &&
    Boolean(process.env.AWS_ACCESS_KEY_ID) &&
    Boolean(process.env.AWS_SECRET_ACCESS_KEY) &&
    Boolean(process.env.AWS_REGION);
  if (s3) {
    return {
      name: "s3",
      configured: true,
      details: "S3_BUCKET/AWS_* (detected; add upload implementation before execute)",
    };
  }

  return { name: "none", configured: false, details: "No supported upload provider env vars found." };
}

async function uploadToCloudinary(dataUrl: string, publicId: string): Promise<string> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary env vars are missing.");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha1")
    .update(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`)
    .digest("hex");

  const form = new FormData();
  form.append("file", dataUrl);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("public_id", publicId);
  form.append("signature", signature);
  form.append("overwrite", "true");

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: form,
  });
  const body = (await response.json()) as { secure_url?: string; error?: { message?: string } };
  if (!response.ok || !body.secure_url) {
    throw new Error(body.error?.message || `Cloudinary upload failed (${response.status}).`);
  }
  return body.secure_url;
}

async function main() {
  const execute = hasArg("--execute");
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("DATABASE_URL is required.");
    process.exit(1);
  }

  const sql = neon(databaseUrl);
  const provider = detectProvider();

  const productRows = (await sql`
    SELECT id, image, octet_length(image) AS bytes
    FROM products
    WHERE image LIKE 'data:%'
    ORDER BY octet_length(image) DESC, id ASC
  `) as Array<{ id: string; image: string; bytes: number | string }>;

  const bannerRows = (await sql`
    SELECT id, image, octet_length(image) AS bytes
    FROM banner_slots
    WHERE image LIKE 'data:%'
    ORDER BY octet_length(image) DESC, id ASC
  `) as Array<{ id: string; image: string; bytes: number | string }>;

  const rows: ImageRow[] = [
    ...productRows.map((row) => ({
      id: String(row.id),
      table_name: "products" as const,
      image: String(row.image),
      bytes: Number(row.bytes),
    })),
    ...bannerRows.map((row) => ({
      id: String(row.id),
      table_name: "banner_slots" as const,
      image: String(row.image),
      bytes: Number(row.bytes),
    })),
  ];

  const totalBytes = rows.reduce((sum, row) => sum + row.bytes, 0);

  console.log("=== Base64 image migration (dry-run by default) ===");
  console.log(`Products with base64 images: ${productRows.length}`);
  console.log(`Banner slots with base64 images: ${bannerRows.length}`);
  console.log(`Total rows: ${rows.length}`);
  console.log(`Total base64 payload: ${bytesToMb(totalBytes)} MB (${totalBytes} bytes)`);
  console.log(`Upload provider: ${provider.name} (${provider.details})`);

  for (const row of rows.slice(0, 20)) {
    console.log(` - ${row.table_name}:${row.id} (${bytesToMb(row.bytes)} MB)`);
  }
  if (rows.length > 20) {
    console.log(` ... and ${rows.length - 20} more`);
  }

  if (!execute) {
    console.log("\nDRY RUN ONLY. No data was changed.");
    console.log("Re-run with --execute AFTER configuring a supported upload provider to migrate images.");
    return;
  }

  if (rows.length === 0) {
    console.log("\nNothing to migrate.");
    return;
  }

  if (!provider.configured) {
    console.error("\nRefusing to execute: no upload provider env var is configured.");
    console.error("Configure Cloudinary (CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET), Vercel Blob (BLOB_READ_WRITE_TOKEN), or S3 (S3_BUCKET + AWS_*), then re-run.");
    process.exit(1);
  }

  if (provider.name !== "cloudinary") {
    console.error(`\nProvider "${provider.name}" is detected but this script currently implements uploads only for Cloudinary.`);
    console.error("No data was changed. Add an upload implementation for your provider or configure Cloudinary.");
    process.exit(1);
  }

  console.log("\nEXECUTE MODE: uploading images and updating DB image URLs (no deletes).");
  let migrated = 0;
  for (const row of rows) {
    const publicId = `bilal-mega-store/${row.table_name}-${row.id}`.replace(/[^a-zA-Z0-9/_-]/g, "_");
    const url = await uploadToCloudinary(row.image, publicId);

    if (row.table_name === "products") {
      await sql`
        UPDATE products
        SET image = ${url}, updated_at = NOW()
        WHERE id = ${row.id} AND image = ${row.image}
      `;
    } else {
      await sql`
        UPDATE banner_slots
        SET image = ${url}, updated_at = NOW()
        WHERE id = ${row.id} AND image = ${row.image}
      `;
    }

    migrated += 1;
    console.log(`Migrated ${row.table_name}:${row.id} -> ${url}`);
  }

  console.log(`\nDone. Migrated ${migrated}/${rows.length} rows.`);
  console.log("Re-run in dry-run mode to confirm zero remaining base64 images.");
}

main().catch((error) => {
  console.error("Migration failed:", error);
  process.exit(1);
});
