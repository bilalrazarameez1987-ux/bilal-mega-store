# Bilal Mega Store

A white-and-gold watch storefront with a shared Neon PostgreSQL catalog, a password-protected admin panel, database-backed orders and ntfy alerts. Built with Next.js 16 (App Router), React 19 and TypeScript.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Fill in `.env` first — the app needs `DATABASE_URL` from Neon before the catalog or checkout will work.

Open:

- Store: `http://localhost:3000`
- Admin: `http://localhost:3000/admin` → redirects to `/admin/login`

## Environment variables

There is **one** local env file: `.env`. It is gitignored — never commit it. `.env.example` is a safe template and is committed.

| Variable | Where it is used | Example |
| --- | --- | --- |
| `DATABASE_URL` | Neon pooled connection string (server-only) | `postgresql://user:pass@ep-xxx.region.aws.neon.tech/dbname?sslmode=require` |
| `NTFY_SERVER` | ntfy server URL (server-only) | `https://ntfy.sh` |
| `NTFY_TOPIC` | Order notification topic (server-only) | `bilal-mega-store-074` |
| `NTFY_TOKEN` | Optional token for a private ntfy topic | blank for public topics |
| `ADMIN_PASSWORD` | Admin login password (server-only) | `your-password` |
| `ADMIN_SESSION_SECRET` | Signs the admin session cookie (server-only) | long random string |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Public WhatsApp number | `923343321074` |

### ntfy order alerts

Every successful checkout calls `lib/ntfy.ts`, which POSTs the order summary to
`${NTFY_SERVER}/${NTFY_TOPIC}`. A notification failure is logged but never fails
an order that was already committed.

To receive alerts:

1. Install the ntfy app (Android/iOS) or open `https://ntfy.sh` in a browser.
2. Subscribe to the topic stored in `NTFY_TOPIC` in your `.env`.
3. Keep `NTFY_SERVER=https://ntfy.sh`, or point it to your self-hosted ntfy server.
4. For a private topic, set `NTFY_TOKEN`; for a public topic, leave it blank.
5. Restart the app after changing any ntfy environment variable.

If messages appear only after opening the ntfy app but no banner pops up, the
topic is working and the issue is device push delivery:

- **Android:** Settings → Apps → ntfy → Notifications → allow notifications. Also disable battery optimisation for ntfy (`Settings → Apps → ntfy → Battery → Unrestricted`).
- **iOS:** Settings → ntfy → Notifications → allow alerts, and make sure Focus/Do Not Disturb is not silencing them.
- Avoid using the browser tab as your only client; use the official ntfy app for reliable background push.

### Neon setup

#### CLI (recommended)

```bash
npm i -g neon@latest
neon login
neon init -y --org-id <org-id> --project-id <project-id> --branch production --services postgres
neon deploy
```

`neon init` writes a gitignored `.neon` file that links this directory to the selected project/branch. `neon deploy` provisions services declared in `neon.ts` and writes their environment variables to `.env.local` (or `.env` when one already exists). On Windows PowerShell, use `neon.cmd` if the `.ps1` shim is blocked by the execution policy.

#### Manual

1. Create a project at [Neon Console](https://console.neon.tech) and choose a region close to your users.
2. Open **Connection Details**, select the pooled connection string, and copy it into `DATABASE_URL`.

After either approach:

1. On first request the app creates the `products` and `orders` tables, indexes, and the atomic `bms_place_order` function automatically. It seeds the two demo watches only when the catalog has never been initialized.
2. Use the admin panel’s **Reset demo data** action if you want to restore the original two watches later.

`DATABASE_URL` is only read by server-side route handlers. Never prefix it with `NEXT_PUBLIC_`.

Generate a session secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Deploy to Vercel

1. Push this folder to GitHub/GitLab/Bitbucket.
2. Import the repository in Vercel (framework is detected automatically via `vercel.json`).
3. Go to **Project Settings → Environment Variables** and add every variable from the table above for **Production**, **Preview** and **Development**. Use the Neon pooled `DATABASE_URL` for each environment (Preview and Development can point to a separate Neon branch).
4. Deploy. Build command: `npm run build` (Vercel uses this automatically).

> `.env` is for local development only. Vercel uses the values entered in its dashboard — it does not read a committed env file. Do not upload `.env` to GitHub.

## Features

- Shared Neon PostgreSQL catalog and orders — admin edits and stock changes are visible to every visitor and device
- 2 seeded demo watches (silver dial + gold dial, Rs. 3,000 each, compare-at Rs. 4,500)
- Public `GET /api/products`, protected admin product create/update/delete/import/reset endpoints, and `GET /api/admin/orders`
- Cart drawer with on-site checkout (name, phone, optional delivery address and notes) and an Order Confirmed view with reference ID, itemized summary and subtotal
- Atomic checkout: stock is verified and decremented in Postgres and the order is inserted in one transaction; `409` is returned when stock is insufficient
- Active cart and recent order references remain in `localStorage`; the product catalog does not
- ntfy notification on every placed order; WhatsApp is an opt-in confirmation link, never opened automatically
- Admin dashboard with product CRUD, stock stepper, status badges, search/filter, JSON export/import, reset demo data, and an Orders view
- HttpOnly, HMAC-signed admin session cookie (Secure on Vercel production)
- Responsive white/gold theme

## API overview

| Endpoint | Access | Purpose |
| --- | --- | --- |
| `GET /api/products` | Public | Live catalog, featured first |
| `POST /api/admin/products` | Admin | Create a product |
| `PATCH /api/admin/products/[id]` | Admin | Update any field or stock only |
| `DELETE /api/admin/products/[id]` | Admin | Delete a product |
| `POST /api/admin/products/import` | Admin | Replace or upsert validated JSON products |
| `POST /api/admin/products/reset` | Admin | Restore the seeded demo catalog |
| `GET /api/admin/orders` | Admin | Recent orders, newest first |
| `POST /api/orders` | Public | Validate stock, create order, decrement stock |

## Note

Catalog and order storage are server-side in Neon. Only the active shopping cart and recent order references (for reopening the WhatsApp confirmation link) stay in the browser.
