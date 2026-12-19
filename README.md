# The Wishlist — A Personal Catalogue

A vintage-styled personal wishlist & treasury for watch collectors. Save the pieces you want, add to your balance over time, and see what you can buy now — presented like a horology ledger (parchment, serif type, Roman numerals).

## Features
- **Catalogue** — wishlist as product-style cards (photo, name, price, source, link). Search, filter (within reach / awaiting / no price), and sort.
- **Add by link** — paste a product link (Amazon/Flipkart/any shop) to fetch details, or enter them manually.
- **Affordability** — shows *“Since you have ₹xxxx, you can buy these products now.”* Affordable items are within reach; others show *“You need ₹xxx more to buy this.”* with a progress bar.
- **Treasury** — balance ledger. Add funds over time (each deposit recorded); total is the sum of entries.
- **Acquired** — mark a wish as acquired to move it to your collection.
- **Saved to Supabase** — data is stored in Supabase (persists across sessions/devices). No import/export needed.

## Pages
- `/` Catalogue (summary + add wish + wishlist)
- `/treasury` Treasury (balance + deposit ledger)
- `/acquired` Acquired collection

## Setup (Supabase)

1. Create a project at https://supabase.com/dashboard
2. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy env file and fill in your keys (Project Settings -> API):
   ```sh
   cp .env.local.example .env.local
   ```
   Set:
   - `VITE_SUPABASE_URL` = your project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon/public key
4. Install and run:
   ```sh
   npm install
   npm run dev
   ```

> Note: this build is a single-user personal ledger (no sign-in) as requested. The schema uses open RLS policies for the anon key — keep your anon key private. For stricter privacy, add Supabase Auth and user-scoped RLS (notes in `schema.sql`).

## Link auto-fetch (Amazon / Flipkart)

Pasting a link and clicking **Fetch details** works via a server-side metadata function (browsers can't read Amazon/Flipkart pages directly).

- Deploy the included Edge Function:
  ```sh
  supabase functions deploy fetch-metadata --no-verify-jwt
  ```
- Then set in `.env.local`:
  ```
  VITE_META_FETCH_URL=https://<YOUR_PROJECT_REF>.supabase.co/functions/v1/fetch-metadata
  ```
- If fetch is not configured or a shop blocks the read, manual entry still works.

## Scripts
- `npm run dev` — run locally
- `npm run build` — production build
- `npm run lint` — typecheck

## Tech
Vite + React + TypeScript + React Router + Supabase. Custom vintage CSS (no UI framework).
