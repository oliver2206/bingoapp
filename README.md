# Bingo Card Checker

1–75 Bingo caller flashboard with automatic card daubing and real-time winner detection.
Players watch at `/`, the host runs the game from `/#admin`.

## Run in the terminal

```bash
npm install
cp .env.example .env      # optional – see below
npm run dev               # http://localhost:3000  (hot reload)
```

Production-style run:

```bash
npm run build
npm start                 # serves dist/ + API on http://localhost:3000
```

Change the port with `PORT=4000 npm start`.
Game data is saved to `.data/store.json`, so it survives restarts.

## Deploy to Vercel

Vercel functions have no persistent disk and no long-lived connections, so on Vercel
the app stores its data in **Upstash Redis** and viewers get updates by polling
(every 3 s) instead of SSE.

1. Push this folder to a GitHub repo (or run `npx vercel` from this folder).
2. In Vercel, **Add New → Project** and import the repo. Defaults are fine
   (framework: Vite, build: `npm run build`, output: `dist`).
3. In the project go to **Storage → Create / Connect Database → Upstash Redis**
   (Marketplace) and connect it to the project. This adds the
   `KV_REST_API_URL` / `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_*`) variables.
4. (Recommended) Under **Settings → Environment Variables** add
   `ADMIN_PASSCODE` (and optionally `SESSION_SECRET`).
   If you skip `ADMIN_PASSCODE`, the first person to open `/#admin` creates the
   admin account – do this immediately after deploying.
5. **Redeploy** (so the new variables take effect) and open the site.

### Environment variables

| Variable | Needed | Purpose |
| --- | --- | --- |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_*`) | Vercel: **yes** | Database |
| `ADMIN_PASSCODE` | recommended | Admin password (username `admin`) |
| `SESSION_SECRET` | optional | Signs admin sessions (auto-generated and stored if empty) |

## Project layout

```
server.ts          terminal entry (Vite dev middleware / static dist)
api/index.ts       Vercel serverless entry
server/app.ts      Express API (shared by both)
server/persistence.ts   Upstash Redis | local file | memory
src/               React frontend
```
