# Bilal Mega Store

A white-and-gold watch storefront with a password-protected admin panel and ntfy order alerts. Built with Next.js 16 (App Router), React 19 and TypeScript.

## Run locally

```bash
npm install
npm run dev
```

Open:

- Store: `http://localhost:3000`
- Admin: `http://localhost:3000/admin` → redirects to `/admin/login`

## Environment variables

There is **one** local env file: `.env`. It is gitignored — never commit it.

| Variable | Where it is used | Example |
| --- | --- | --- |
| `NTFY_SERVER` | ntfy server URL (server-only) | `https://ntfy.sh` |
| `NTFY_TOPIC` | Order notification topic (server-only) | `bilal-mega-store-074` |
| `NTFY_TOKEN` | Optional token for a private ntfy topic | blank for public topics |
| `ADMIN_PASSWORD` | Admin login password (server-only) | `your-password` |
| `ADMIN_SESSION_SECRET` | Signs the admin session cookie (server-only) | long random string |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Public WhatsApp number | `923343321074` |

Generate a session secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Deploy to Vercel

1. Push this folder to GitHub/GitLab/Bitbucket.
2. Import the repository in Vercel (framework is detected automatically via `vercel.json`).
3. Go to **Project Settings → Environment Variables** and add every variable from the table above for **Production**, **Preview** and **Development**.
4. Deploy. Build command: `npm run build` (Vercel uses this automatically).

> `.env` is for local development only. Vercel uses the values entered in its dashboard — it does not read a committed env file. Do not upload `.env` to GitHub.

## Features

- 2-product watch catalog (silver dial + gold dial, Rs. 3,000 each)
- Cart drawer with WhatsApp checkout
- ntfy notification on every checkout attempt, followed by WhatsApp handoff
- Admin dashboard with product CRUD, stock stepper, status badges, search/filter, JSON export/import, reset demo data
- HttpOnly, HMAC-signed admin session cookie (Secure on Vercel production)
- Responsive white/gold theme

## Note

Product data is currently stored in the browser's `localStorage`, so admin changes are local to each browser. To share catalog changes across all visitors and devices, connect the existing repository layer (`lib/product-repository.ts`) to a database and authenticated API.
