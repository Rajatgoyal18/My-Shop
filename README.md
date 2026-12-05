# Goyal Garments — Shop Catalog

Customers link kholke saare items (photos, price, sizes) dekhte hain aur **WhatsApp / Call** se order dete hain.
Papa `/admin` pe login karke phone se naye items + photos daalte hain.

**Stack (sab free):** React + Vite (frontend) · Supabase (database + photo storage + login) · Vercel (hosting)

```
frontend/          ← poori app yahi hai
  src/config.js    ← dukaan ka naam, phone, WhatsApp, address yahan badlo
supabase/schema.sql← database setup (ek baar run karna hai)
backend/           ← purana Express server — ab use nahi hota
old-version/       ← purane frontend ka backup
```

## Local pe chalao

```powershell
cd frontend
npm install
npm run dev
```

Bina Supabase keys ke app **demo mode** mein chalti hai (sample items, data sirf browser mein).
`/admin` pe koi bhi email/password se login ho jaata hai.

## Deploy karo (one-time, ~20 min, ₹0)

### 1. Supabase (database + photos)
1. https://supabase.com pe free account → **New project** (region: Mumbai).
2. **SQL Editor** → New query → `supabase/schema.sql` ka poora content paste → **Run**.
3. **Authentication → Sign In / Providers** → "Allow new users to sign up" **OFF** kar do.
4. **Authentication → Users → Add user** → papa ka email + password, "Auto Confirm User" ✔.
5. SQL Editor mein (email badal ke) run karo:
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'papa@example.com';
   ```
6. **Project Settings → API** se `Project URL` aur `anon`/publishable key copy karo.

### 2. Local test with real database
`frontend/.env` banao (`.env.example` copy karke) aur dono values daalo → `npm run dev` → `/admin` pe papa ke login se ek item daal ke dekho.

### 3. Vercel (website live)
1. Ye folder GitHub pe push karo (`.gitignore` secrets ko bahar rakhta hai).
2. https://vercel.com → GitHub se login → **Add New Project** → repo chuno.
3. **Root Directory:** `frontend` · Framework: Vite (auto).
4. **Environment Variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` daalo → **Deploy**.
5. Link milega, jaise `goyal-garments.vercel.app`. Yahi customers ko bhejo.
   Papa ke phone pe `…/admin` kholke "Add to Home screen" kar do.

### 4. Supabase ko jagaye rakho (optional, recommended)
Free Supabase project 7 din bina activity ke pause ho jaata hai. GitHub repo → Settings → Secrets → Actions
mein `SUPABASE_URL` aur `SUPABASE_ANON_KEY` daal do; `.github/workflows/keepalive.yml` har 3 din ping karega.
Agar kabhi pause ho bhi jaaye to Supabase dashboard pe "Restore" dabao, data safe rehta hai.

## Free limits (kaafi hain)
- Supabase storage 1 GB → photos phone pe hi compress hoti hain (~150 KB each) → **~5000+ photos**
- Vercel / Supabase bandwidth: chhoti dukaan ke liye kaafi
