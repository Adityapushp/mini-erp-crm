# Deployment Walkthrough (Neon + Render + Vercel — all free tier)

This assumes the project is pushed to a GitHub repo (Render and Vercel both deploy from
Git). If you haven't yet:

```bash
cd mini-erp-crm
git init
git add .
git commit -m "Initial commit — Mini ERP + CRM"
gh repo create mini-erp-crm --public --source=. --push
# or: create the repo on github.com, then
# git remote add origin <your-repo-url> && git push -u origin main
```

## 1. Database — Neon (Postgres)

1. Go to https://neon.tech → sign up (GitHub login is fastest) → **New Project**.
2. Name it `mini-erp-crm`, pick any region close to you, Postgres 18.
3. On the project dashboard, copy the **connection string** shown (starts with
   `postgresql://...`). Use the "Pooled connection" string if offered — better for a
   serverless-style backend host.
4. Keep this tab open — you'll paste this string into Render as `DATABASE_URL`.

## 2. Backend — Render

1. Go to https://render.com → sign up → **New +** → **Blueprint**.
2. Connect your GitHub account and pick the `mini-erp-crm` repo. Render will detect
   `backend/render.yaml` automatically (it's already in the repo) and pre-fill the service.
3. Before deploying, it will prompt for the two `sync: false` variables — fill in:
   - `DATABASE_URL` → the Neon connection string from step 1
   - `CORS_ORIGIN` → leave as `http://localhost:5173` for now; you'll update this once
     you have the Vercel URL (step 3), then redeploy
4. Click **Apply**. Render will run `npm install` (which also runs `prisma generate` via
   the `postinstall` script), build, then run `npx prisma migrate deploy` before starting
   the server — this creates all tables on your Neon database.
5. Once live, copy the backend's URL, e.g. `https://mini-erp-crm-backend.onrender.com`.
6. **Seed the four test users** — Render's free web services don't give you a persistent
   shell by default, so the simplest option is to run the seed once from your own machine
   pointed at the Neon database:
   ```bash
   cd backend
   DATABASE_URL="<paste the same Neon connection string>" npm run seed
   ```
   (Or use Render's Shell tab if your plan includes it.)

> Free-tier note: Render's free web services spin down after ~15 minutes idle and take
> ~30–60s to wake on the next request. That's normal — mention it in your submission notes
> if the reviewer hits a slow first load.

## 3. Frontend — Vercel

1. Go to https://vercel.com → sign up → **Add New** → **Project** → import the same
   `mini-erp-crm` repo.
2. Set **Root Directory** to `frontend` (Vercel asks this during import).
3. Framework preset should auto-detect as Vite. Build command `npm run build`, output
   directory `dist` (both already correct via `vercel.json`, no changes needed).
4. Add an environment variable: `VITE_API_URL` = your Render backend URL from step 2.6
   (no trailing slash), e.g. `https://mini-erp-crm-backend.onrender.com`.
5. Click **Deploy**. Once live, copy the Vercel URL, e.g.
   `https://mini-erp-crm.vercel.app`.

## 4. Close the loop: update CORS

Go back to Render → your backend service → **Environment** → set `CORS_ORIGIN` to your
real Vercel URL from step 3.5 → save (this triggers an automatic redeploy).

## 5. Verify

1. Open your Vercel URL.
2. Log in with `admin@erp.test` / `Password123!` (or any seeded role).
3. Add a product, add a customer, create a draft challan, confirm it, check stock dropped.

## What to put in your submission
- GitHub repo link
- Live frontend URL (Vercel)
- Live backend URL (Render) — reviewers can hit `<backend-url>/health` to confirm it's up
- Test credentials table (already in README.md)
- `postman_collection.json`, with `{{baseUrl}}` updated to the live backend URL
- README.md (already covers setup, architecture, and known limitations)
