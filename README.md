<div align="center">

# Goyal Garments

**An online catalog for a family clothing store in Bathinda, Punjab.**
Customers browse the latest arrivals and order by WhatsApp or phone call.
The owner adds new stock, with photos, straight from their phone.

**[goyal-garments.vercel.app](https://goyal-garments.vercel.app)**

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Storage-3ECF8E?logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Hosted%20on-Vercel-000?logo=vercel&logoColor=white)
![Cost](https://img.shields.io/badge/Running%20cost-%E2%82%B90-brightgreen)

</div>

---

## Features

### For customers
- **Browse the collection:** a fast, mobile-first product grid with photos, prices and sizes.
- **Search and filter:** search by name or brand, filter by Men / Women / Kids / Clearance Zone, sort by newest or price.
- **Clear pricing:** discounts are calculated from MRP, items without a price show *Price on request*, and badges mark **New**, **Clearance**, **% off** and **Sold out**.
- **Product pages:** a swipeable photo gallery with a full-screen view, plus available sizes and details.
- **One-tap ordering:** *Order on WhatsApp* opens a chat with the item name, price and link already filled in. There is also *Call to order*.
- **Shareable links:** every product has its own link that previews well in WhatsApp.
- **Clearance Sale showcase:** when Clearance Zone has items in stock, the home page shows a sale announcement bar, an "Up to X% off" sticker and an auto-sliding carousel of offers.
- **Separate pages:** Home, Men (`/men`), Women (`/women`), Kids (`/kids`), Sale (`/sale`), All products (`/shop`) and search results (`/search?q=…`), with grid or list view.
- **Filters:** price, discount, size, brand, availability (and category on search). A left column on desktop, a Filters button on phones. Filters stay in the link, so a filtered page can be shared.
- **Related items:** a product page suggests similar items (same type, brand and price range) from the same department.

### For the shop owner (`/admin`)
- **Phone-friendly panel:** large buttons and simple forms.
- **Add items in seconds:** take photos with the camera or pick from the gallery (up to 6 per item), then add name, optional price and MRP, one or more categories, brand, sizes and a description.
- **Automatic photo compression:** a 5 MB photo is reduced to about 150 KB in the browser before upload, which saves storage and data.
- **Stock toggle:** mark an item *Sold out* or *In stock* with one tap.
- **Edit or delete** any item at any time. Removed photos are also cleaned out of storage.
- **Secure by design:** only accounts on the admin allow-list can make changes, and public sign-ups are disabled.

---

## Architecture

```
 Customer / Owner (browser)
          │
          ▼
 ┌──────────────────┐        ┌───────────────────────────────┐
 │  Vercel          │        │  Supabase                     │
 │  React + Vite    │──────▶ │  • Postgres  (products)       │
 │  static site     │        │  • Storage   (product photos) │
 │  + daily cron    │──ping─▶│  • Auth      (owner login)    │
 └──────────────────┘        └───────────────────────────────┘
```

- **No custom backend server.** The browser talks directly to Supabase.
- **Security** is enforced in the database through Row Level Security:
  - anyone can *read* products;
  - only users in the `admins` table can *insert, update or delete* products and photos.
- **Keep-alive:** free Supabase projects pause after 7 days without activity. A Vercel cron job (`/api/keepalive`) pings the database daily to prevent this.

---

## Project structure

```
.
├── frontend/                 # The web app (deployed to Vercel)
│   ├── src/
│   │   ├── config.js         # ← Shop name, phone, WhatsApp, address, hours
│   │   ├── pages/            # Home, Product, Admin, Editor
│   │   ├── components/       # Cards, layout, icons, toasts
│   │   ├── lib/
│   │   │   ├── store.js      # All data access (Supabase + local demo mode)
│   │   │   ├── images.js     # In-browser photo compression
│   │   │   └── supabase.js   # Supabase client
│   │   └── styles.css        # Design system and all styles
│   ├── api/keepalive.js      # Daily cron endpoint
│   └── vercel.json           # SPA routing + cron schedule
├── supabase/schema.sql       # Database tables, security rules, storage bucket
├── backend/                  # Legacy Express server (no longer used)
└── old-version/              # Backup of the original frontend
```

---

## Running locally

**Requirements:** Node.js 18 or newer.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

- **Without a `.env` file** the app runs in **demo mode**. It shows sample products and saves data only in your browser. Any email and password work at `/admin`.
- **To use the real database**, copy `frontend/.env.example` to `frontend/.env` and fill in:

  ```env
  VITE_SUPABASE_URL=https://<project-ref>.supabase.co
  VITE_SUPABASE_ANON_KEY=<anon-or-publishable-key>
  ```

  Both values are public by design. Your data is protected by the database rules, not by keeping these values secret.

---

## Deploying from scratch

### 1. Supabase
1. Create a free project at [supabase.com](https://supabase.com). Choose the **South Asia (Mumbai)** region.
2. Open **SQL Editor**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
3. Go to **Authentication → Sign In / Providers** and turn **off** "Allow new users to sign up".
4. Go to **Authentication → Users → Add user** and create the owner's account. Tick **Auto Confirm User**.
5. Add that account to the admin allow-list:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'owner@example.com';
   ```
6. Copy the **Project URL** and the **anon / publishable key** from **Project Settings → API**.

### 2. Vercel
1. Import this repository at [vercel.com/new](https://vercel.com/new).
2. Set **Root Directory** to `frontend`. Vite is detected automatically.
3. Add the environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Click **Deploy**. After this, every push to `main` redeploys the site automatically.

---

## Environments

There are two fully separate environments. Each has its own branch, website, database and photo storage, so testing never touches the live shop.

| | Production | Test |
|---|---|---|
| Git branch | `main` | `test` |
| Website | [goyal-garments.vercel.app](https://goyal-garments.vercel.app) | [goyal-garments-test.vercel.app](https://goyal-garments-test.vercel.app) |
| Vercel project | `goyal-garments` | `goyal-garments-test` |
| Supabase project | `My Shop` | `My Shop Test` |
| `VITE_APP_ENV` | *(unset)* | `test` (shows a TEST banner and blocks search indexing) |

**Workflow**
1. Make changes on the `test` branch and push. Only the test site redeploys.
2. Check them on the test site.
3. Merge `test` into `main` and push. The live site redeploys.

**Running locally against either database**
- `npm run dev` uses `frontend/.env` (production database)
- `npm run dev:test` uses `frontend/.env.test` (test database, shows the TEST banner)

Both files are git-ignored. The test site's daily keep-alive cron runs against the test database, so neither Supabase project pauses.

Each Vercel project uses an *Ignored Build Step* so that it only builds its own branch. Database schema changes must be applied to both Supabase projects. Run them on **test first**.

---

## Common tasks

| Task | How |
|---|---|
| Change phone, WhatsApp, address or hours | Edit [`frontend/src/config.js`](frontend/src/config.js) and push |
| Add another admin | Create the user in Supabase Auth, then run the `insert into public.admins …` query |
| Remove an admin | `delete from public.admins where user_id = (select id from auth.users where email = '…');` |
| Reset the owner's password | Supabase → Authentication → Users → ⋯ → *Send password recovery* |
| Add a category | Add it to `CATEGORIES` in `config.js` **and** to `products_categories_check` in `schema.sql`, then re-run `schema.sql` on both databases |
| Change size lists | Edit `SIZE_GROUPS` in `config.js` (no database change needed) |
| Apply a database change | Re-run `supabase/schema.sql` in the SQL Editor. It is idempotent and upgrades older databases. Run it on **test** first, then on production **before** merging to `main` |
| Supabase project paused | Supabase dashboard → **Restore project**. No data is lost |

---

## Free-tier limits

| Resource | Free allowance | What it means here |
|---|---|---|
| Supabase storage | 1 GB | ~5,000+ compressed product photos |
| Supabase database | 500 MB | Hundreds of thousands of products |
| Supabase egress | 5 GB / month | Plenty for a local shop's traffic |
| Vercel bandwidth | 100 GB / month | More than enough |

---

## License

[MIT](LICENSE) © 2026 Rajat Goyal
