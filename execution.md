# AZY — Execution Guide

Everything you have to do, in order, to take this repository from "code exists"
to "running platform other people can log into".

Each step names **the exact file** and **the exact command**. Steps marked
**[DONE]** were verified working on this machine on 2026-09-10 — read them, tick
them off, and move on. Steps marked **[DO THIS]** are outstanding.

Stack stays MERN throughout: **M**ongoDB Atlas · **E**xpress · **R**eact (via
Next.js) · **N**ode.

---

## Part 0 — What already works (verified, don't redo)

I ran these checks before writing this guide:

| Check | Result |
|---|---|
| `server/.env` exists and is filled in | Real Atlas URI (db name `azy`), 96-char `JWT_SECRET` — **not** placeholders |
| Server boots | `[db] connected to MongoDB (azy)` → `listening on http://localhost:5000` |
| `GET /api/health` | `{"status":"ok"}` |
| Login as `azytest@gmail.com` / `azy123` | 200, cookie set, `/api/auth/me` returns the admin |
| All authed endpoints (`/feed`, `/canverses`, `/converse`, `/marketplace`, `/events`, `/spaces`, `/discover`, `/notifications`, `/admin/stats`) | all **200** |
| Database contents | 5 users, 12 collections, all indexes built (incl. `coordinates_2dsphere` for the map) |
| Unique indexes actually applied | `users.email`, `profiles.userId`, `collectives.name`, `memberships.(userId, collectiveId)` ✓ |
| `client` TypeScript | `npx tsc --noEmit` → clean |
| `client` production build | `npm run build` → succeeds, 17 routes, middleware (`Proxy`) active |

**So: the app already runs locally.** The work left is (a) three repo hygiene
fixes, (b) hardening, (c) getting it onto the internet.

---

# Part A — Local run (confirm it works on your side)

## Step 1 — Check Node version  **[DONE — v24.15.0]**

```bash
node -v   # must be v18 or newer
```

## Step 2 — Install dependencies  **[DONE]**

```bash
cd ~/MyProjects/AZY/server && npm install
cd ~/MyProjects/AZY/client && npm install
```

## Step 3 — `server/.env`  **[DONE]**

Already present and filled. For reference, the keys it must contain (documented
in `server/.env.example`):

```
MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, CLIENT_ORIGIN, PORT, NODE_ENV,
SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, DEMO_EMAIL, DEMO_PASSWORD
```

`server/src/server.js` exits at boot if `JWT_SECRET` is missing, and
`server/src/config/db.js` throws if `MONGODB_URI` is missing — so a bad `.env`
fails loudly, not mysteriously.

## Step 4 — `client/.env.local`  **[DONE]**

**File:** `client/.env.local`

```
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Read by `client/lib/axios.ts` as the axios `baseURL`. If it were missing, every
request would go to the Next.js server and 404.

## Step 5 — Seed the database  **[DONE — 5 users present]**

**File:** `server/src/seed.js` and `server/src/demoSeed.js`. Both are safe to
re-run; they skip whatever already exists.

```bash
cd ~/MyProjects/AZY/server
npm run demo   # 5 accounts, one per role, + content in every section
npm run seed   # first real admin + 3 Discover articles
```

Current accounts in your DB (all password `azy123`):

| Email | Role |
|---|---|
| `azytest@gmail.com` | admin (all-access) |
| `artist@azy.test` | artist |
| `collective@azy.test` | collective |
| `space@azy.test` | space |
| `enthusiast@azy.test` | enthusiast |

Note `npm run seed` has **not** been run yet — `admin@azy.co.ke` is not in the
database. That's fine locally (the demo admin covers it), but you *will* need it
in production (Step 15).

## Step 6 — Run both servers  **[DONE]**

Two terminals:

```bash
# terminal 1
cd ~/MyProjects/AZY/server && npm run dev

# terminal 2
cd ~/MyProjects/AZY/client && npm run dev
```

Open http://localhost:3000 → log in as `azytest@gmail.com` / `azy123`.

> **The frontend must be on port 3000.** It's the origin in `CLIENT_ORIGIN`. If
> 3000 is busy Next.js quietly uses 3001 and every API call dies on CORS with a
> confusing browser error. Either free port 3000 or change `CLIENT_ORIGIN` in
> `server/.env` to match.

---

# Part B — Fix these before you push or deploy

## Step 7 — Add a root `.gitignore`  **[DO THIS — this one matters]** [NADYDONE]

**Problem:** `server/.gitignore` contains only `.env`. There is **no root
`.gitignore`**, so `server/node_modules/` (26 MB, ~10k files) is currently
untracked-but-not-ignored and will be swept into your next `git add .`.

**File to create:** `/home/koskei-nady/MyProjects/AZY/.gitignore`

```gitignore
# dependencies
node_modules/

# environment
.env
.env.local
.env*.local

# build output
client/.next/
client/out/
client/tsconfig.tsbuildinfo

# logs / os
*.log
npm-debug.log*
.DS_Store
```

Then confirm it worked:

```bash
cd ~/MyProjects/AZY
git check-ignore -v server/node_modules/mongoose/package.json   # should print the rule
git status --short | grep node_modules                          # should print nothing
```

If you have *already* committed `node_modules` at some point:

```bash
git rm -r --cached server/node_modules client/node_modules
git commit -m "chore: stop tracking node_modules"
```

## Step 8 — Pin the Node version for Render  **[DO THIS]**

Render picks its own default Node version if you don't say. Express 5 + Mongoose
8 want Node 18+; you're developing on 24.

line:
[NADYDONE]
**File:** `server/package.json` — add after the `"main"` 
```json
  "engines": { "node": ">=20" },
```
[NADYDONE]
**File:** `client/package.json` — add after the `"private": true` line:

```json
  "engines": { "node": ">=20" },
```

## Step 9 — Cap the Mongo connection pool  **[DO THIS — 1 line]** [NADYDONE]

Mongoose defaults to `maxPoolSize: 100`. Atlas free tier (M0) allows 500
connections total. One instance is fine, but if Render ever restarts while the
old instance is draining you can briefly double up. Ten is generous for 50 users.

**File:** `server/src/config/db.js` — inside the existing `mongoose.connect()`
options object, add one line under `serverSelectionTimeoutMS`:

```js
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10_000,
    maxPoolSize: 10, // M0 allows 500 connections cluster-wide; 10 is ample for ~50 users
  })
```

## Step 10 — Rate-limit the auth routes  **[DO THIS — you're submitting this as a Cyber Security project]** [NADYDONE]

Right now `POST /api/auth/login` can be hit unlimited times. Bcrypt makes each
guess slow, but nothing stops an attacker from queuing thousands — and nothing
stops them from exhausting your single Render instance's CPU doing it. This is
the most visible security gap in the codebase.

**Install:** [NADYDONE]

```bash
cd ~/MyProjects/AZY/server
npm install express-rate-limit
```

**File:** `server/src/app.js`

1. Add to the imports at the top, next to `helmet`: [NADYDONE]

```js
import rateLimit from 'express-rate-limit'
```

2. Add above the `// --- Routes ---` comment: [NADYDONE]

```js
// Brute-force protection on the only public endpoints (NFR-02). 20 attempts per
// IP per 15 minutes is far above what a real person needs and far below what a
// password-guessing script needs. `trust proxy` is already set above, so
// req.ip is the client's real address on Render, not the proxy's.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in 15 minutes.' },
})
```

3. Change the auth mount from: [NADYDONE]

```js
app.use('/api/auth', authRoutes)
```

to:

```js
app.use('/api/auth', authLimiter, authRoutes)
```

**Verify:** [NADYDONE]

```bash
cd ~/MyProjects/AZY/server && npm run dev
# in another terminal — the 21st should return 429
for i in $(seq 1 21); do curl -s -o /dev/null -w "%{http_code} " -X POST \
  http://localhost:5000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"nobody@x.com","password":"wrong"}'; done; echo
```

## Step 11 — Commit [NADYDONE]

```bash
cd ~/MyProjects/AZY
git add -A
git status          # LOOK at this list. No node_modules, no .env, no .env.local.
git commit -m "chore: gitignore, node engines, connection pool, auth rate limiting"
git push origin master
```

Render deploys from GitHub, so this push is a prerequisite for Part D.

---

# Part C — MongoDB Atlas (production)

You already have a working cluster (your `.env` points at a real one). These
steps are about making it safe to expose to the internet.

## Step 12 — Decide: one cluster or two? [NADYSKIPPED]

**Recommendation for a 50-user test phase: one cluster, two databases.** Cheaper
and simpler, and the free tier only gives you one cluster anyway.

Your current URI ends `.../azy?retryWrites=true&w=majority`. The `azy` there is
the database name. For production, use a *different* database name on the same
cluster so your test data and real data never mix:

- Local dev → `.../azy_dev?...`
- Production → `.../azy?...`

**File:** `server/.env` → change the db segment of `MONGODB_URI` to `azy_dev`.
Then re-run `npm run demo` to repopulate the new dev database.

(Skip this if you'd rather keep one database — it just means your test accounts
show up in production and you delete them by hand at Step 16.)

## Step 13 — Database user with least privilege [NADYSKIPPED]

In Atlas → **Database Access**:

1. Create a *separate* user for production (don't reuse your dev one).
2. Built-in role: **Read and write to any database** is acceptable for now.
   Tighter option: **Only read and write to** → `azy`.
3. Use a long generated password. Copy it — Atlas shows it once.
4. If the password contains `@ : / ? # [ ] %`, **URL-encode it** in the
   connection string or the URI parses wrong. (`@` → `%40`, `#` → `%23`, etc.)

## Step 14 — Network access [NADYDONE]

In Atlas → **Network Access**:

- Render's free tier does **not** give you static outbound IPs, so you must add
  `0.0.0.0/0` ("allow access from anywhere") for the backend to connect.
- This is safe-ish because the database still requires the username + password —
  but say so explicitly in your dissertation's limitations section rather than
  leaving it unexplained. The proper fix is a paid Render plan with static
  outbound IPs, or Atlas Private Endpoints.
- Keep your home IP in the list too, so `npm run seed` works from your laptop.

## Step 15 — Enable backups (M0 has none) [NADYDONE]

The free tier takes **no automated snapshots**. Before any demo or submission:

```bash
# needs mongodb-database-tools installed: sudo apt install mongodb-database-tools
mongodump --uri="<your production MONGODB_URI>" --out=./backup-$(date +%F)
```

mongodump --uri="mongodb+srv://cherotichnady_db_user:dikOYteJXfPMrnSt@azydev.m2bac8o.mongodb.net" --out=./backup-$(date +%F)

Restore with `mongorestore --uri="..." ./backup-YYYY-MM-DD`. Do this the night
before you demo. If the project matters enough, an M10 ($9/mo) adds continuous
backups — but for a 50-user test phase, manual `mongodump` is proportionate.

---

# Part D — Deploy to Render

Your repo is a monorepo (`client/` + `server/` in one repo), so each service
needs its **Root Directory** set. Deploy the backend first — the frontend needs
its URL at build time.

## Step 16 — Backend: Render **Web Service**

New → **Web Service** → connect the GitHub repo.[NADYDONE]

| Setting | Value |
|---|---|
| Name | `azy-api` |
| Root Directory | `server` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

**Environment variables** (Environment tab — these replace `server/.env`, which
is git-ignored and never uploaded): [NADYDONE]

| Key | Value |
|---|---|
| `MONGODB_URI` | production URI from Step 13 |
| `JWT_SECRET` | **a new one**, not your local one. Generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | `2h` |
| `CLIENT_ORIGIN` | `https://azy-client.onrender.com` — fill in after Step 17, see Step 18 |
| `PORT` | `10000` (Render's convention; `server.js` reads `process.env.PORT`) |
| `NODE_ENV` | `production` |
| `SEED_ADMIN_NAME` | `AZY Admin` |
| `SEED_ADMIN_EMAIL` | your real admin email |
| `SEED_ADMIN_PASSWORD` | a strong password you'll change on first login |

`NODE_ENV=production` is load-bearing: `server/src/utils/token.js` switches the
auth cookie to `Secure` + `SameSite=None` only in production, which is what lets
it survive the cross-domain hop between the two Render services. Get this wrong
and login "works" but every subsequent request is a 401.

Deploy, then check: `curl https://azy-api.onrender.com/api/health`

## Step 17 — Frontend: Render **Web Service** (NOT a Static Site) [NADYDONE]

> **Correction to `README.md`:** the README says "Render Static Site". That will
> not work. `client/proxy.ts` is Next.js middleware — the build output confirms
> it (`ƒ Proxy (Middleware)`), and four routes are server-rendered on demand
> (`/collectives/[id]`, `/marketplace/[id]`, `/portfolio/[userId]`,
> `/profile/[userId]`). A static site has no server to run any of that, so your
> auth redirects and dynamic pages would silently break. Use a Web Service.

New → **Web Service** → same repo.

| Setting | Value |
|---|---|
| Name | `azy-client` |
| Root Directory | `client` |
| Build Command | `npm install && npm run build` |
| Start Command | `npm start` |

**Environment variable:**

| Key | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `hhttps://azy-server.onrender.com/` (no trailing slash) |

**This must be set BEFORE the first build.** `NEXT_PUBLIC_*` variables are
inlined into the JavaScript bundle at build time, not read at runtime. If you
add it after deploying, you must trigger a **Manual Deploy → Clear build cache &
deploy**, or the bundle keeps pointing at `localhost:5000`.

*Alternative:* deploy the frontend to **Vercel** instead (Next.js is their
product — zero config, no cold starts, generous free tier). Same single env var.
Then `CLIENT_ORIGIN` becomes your `*.vercel.app` URL. Both are valid; Render
keeps everything on one platform, Vercel is faster and simpler for the frontend.

## Step 18 — Close the CORS loop [NADYDONE]

Go back to the **`azy-api`** service → Environment → set:

```
CLIENT_ORIGIN=https://azy-client.onrender.com
```

(the actual URL Render gave the frontend, no trailing slash). Save — Render
redeploys automatically.

`server/src/app.js` splits this on commas, so during a transition you can set
both: `CLIENT_ORIGIN=https://azy-client.onrender.com,http://localhost:3000`.

## Step 19 — Create the production admin [NADYDONE]

The registration endpoint refuses `role: "admin"` on purpose
(`authController.js`), so the seed script is the only way one exists.

Easiest route — Render dashboard → `azy-api` → **Shell** tab:

```bash
npm run seed
```

Or from your laptop, temporarily pointing at production:

```bash
cd ~/MyProjects/AZY/server
MONGODB_URI="mongodb+srv://cherotichnady_db_user:dikOYteJXfPMrnSt@azydev.m2bac8o.mongodb.net" SEED_ADMIN_EMAIL="azyplatform@gmail.com" \
  SEED_ADMIN_PASSWORD="IN@creative22" npm run seed
```

**Then log in and change that password immediately.**

## Step 20 — Do NOT run `npm run demo` in production

`azy123` is a 6-character password that only exists because the demo script
writes to the DB directly, bypassing the 8-character registration minimum
(NFR-01). Five known accounts with a known weak password on a public URL is an
open door — and an examiner will notice.

If you already ran it against production, the cleanest removal is through the
`/admin` panel: log in as your real admin, find each demo account and delete it.
`adminController.js` already handles the orphaned references that a raw database
delete would leave behind (see the comment at line 74) — so prefer this over
deleting the rows by hand.

If the panel is not reachable for some reason, this script does the same lookup
from the command line. Create it as **`server/src/removeDemo.js`**:

```js
// src/removeDemo.js — one-off cleanup. Run with:
//   MONGODB_URI="<production URI>" node src/removeDemo.js
// It PRINTS what it would remove. Set CONFIRM=yes to actually delete.
import 'dotenv/config'
import mongoose from 'mongoose'
import connectDB from './config/db.js'
import User from './models/User.js'

const EMAILS = [
  'azytest@gmail.com',
  'artist@azy.test',
  'collective@azy.test',
  'space@azy.test',
  'enthusiast@azy.test',
]

await connectDB()
const users = await User.find({ email: { $in: EMAILS } }).select('email role').lean()
console.log('demo accounts found:', users.map((u) => u.email))

if (process.env.CONFIRM === 'yes') {
  const { deletedCount } = await User.deleteMany({ _id: { $in: users.map((u) => u._id) } })
  console.log(`deleted ${deletedCount} account(s).`)
} else {
  console.log('dry run — re-run with CONFIRM=yes to delete.')
}

await mongoose.disconnect()
```

```bash
cd ~/MyProjects/AZY/server
MONGODB_URI="<production URI>" node src/removeDemo.js                # dry run
MONGODB_URI="<production URI>" CONFIRM=yes node src/removeDemo.js    # delete
```

Note this removes the user rows only — their profiles, posts and listings stay
behind as orphans, which is why the `/admin` panel is the better route.

---

# Part E — Post-deploy verification

Work through this in a **fresh incognito window**, in this order. Each line
tests something the previous one doesn't.

1. `curl https://azy-api.onrender.com/api/health` → `{"status":"ok",...}`
2. Frontend home page loads, hero image and fonts render.
3. Visit `/dashboard` while signed out → redirected to `/auth/login?next=/dashboard`
   *(this proves `proxy.ts` middleware is running — the thing a Static Site
   would have broken).*
4. Register a new account → lands on the dashboard.
5. **Hard refresh.** Still signed in? → the cross-domain cookie works. Still
   signed in is the single most likely thing to fail; if you get bounced to
   login, the cause is almost always `NODE_ENV` not being `production` on the
   API, or a trailing slash in `CLIENT_ORIGIN`.
6. Open DevTools → Application → Cookies → `azy_token` shows `HttpOnly` ✓
   `Secure` ✓ `SameSite=None` ✓.
7. `/spaces/map` renders Leaflet tiles and markers.
8. Post to Converse → appears in the feed.
9. Log in as the admin → `/admin` loads. Log in as a non-admin → `/admin`
   redirects to `/dashboard`.
10. Log out → cookie gone → `/dashboard` redirects to login.

**Expect a ~50-second delay on the very first request** after a quiet period.
Render's free tier spins services down after ~15 minutes idle. Both services
sleep independently, so a cold morning load can hit two cold starts. For a live
demo, load the site 2 minutes before you present. If that's unacceptable, the
paid Starter tier removes it.

---

# Part F — Is the database good enough for 50 users?

**Short answer: comfortably yes.** Storage and throughput aren't close to being
the constraint. Measured from your actual database just now:

| Metric | Now (5 users + demo content) | Atlas M0 free tier limit |
|---|---|---|
| Data size | 0.01 MB | — |
| Storage size | 0.28 MB | **512 MB** |
| Index size | 0.89 MB | (counts toward the 512 MB) |
| Collections | 12 | 500 |
| Connections | ~5 | 500 |

**Projection to 50 users.** Per active user: 1 user doc + 1 profile + say 20
content documents (portfolio items, posts, listings, canverses, notifications) —
call it 50 KB generously, since every document stores image *URLs*, never image
bytes. 50 × 50 KB ≈ **2.5 MB of data**. Indexes roughly track data size at this
scale plus the ~0.9 MB fixed floor you already have — call it **5–8 MB total**.

That is **under 2% of the free tier**. You would need somewhere north of 3,000
active users to worry about the 512 MB ceiling.

**Throughput.** M0 is shared CPU and throttles at roughly 100 operations/second.
50 registered users means maybe 5–10 concurrent at peak; a page load costs a
handful of queries. You're an order of magnitude below the throttle.

**The indexes are in place and correct.** I verified them against the live
database — every text index, the `2dsphere` on `spaces.coordinates` that makes
`/api/spaces/nearby` possible, `createdAt: -1` on the feeds, the compound
`(userId, createdAt)` on notifications, and all four unique constraints
(`users.email`, `profiles.userId`, `collectives.name`, and the compound
`memberships.(userId, collectiveId)` that stops double-joins). Nothing to add.

### Four honest caveats — none of them blocking at 50 users

1. **The real bottleneck is Render, not Mongo.** 512 MB RAM and the 15-minute
   spin-down will be what your testers notice. The database will be idle.

2. **Search does collection scans.** `searchController.js` uses `$regex` with
   `$options: 'i'`, which cannot use the text indexes the models define. Across
   six collections holding a few hundred documents this is microseconds and
   genuinely doesn't matter. It would matter at ~50,000 documents. Worth one
   sentence in your dissertation's "future work" — switching to `$text` search
   is a small change and the indexes are already there waiting.

3. **A few endpoints return fixed caps rather than pages.** Spaces cap at 100,
   marketplace at 60, admin lists at 200, notifications at 50. Converse and
   Canverses *are* properly paginated. At 50 users nothing hits a cap; past a
   few hundred, spaces and marketplace would need the same pagination treatment
   Converse already has.

4. **No backups on M0** — Step 15. This is the one that could actually cost you
   real work. Run `mongodump` before every demo.

### What to do at the 50-user mark

Nothing to the schema. If you outgrow it, the upgrade path is: M0 → M10 ($9/mo,
dedicated CPU + continuous backups) and Render free → Starter ($7/mo, no
spin-down). Neither requires a single code change.

---

## Quick reference

```bash
# local dev
cd server && npm run dev          # :5000
cd client && npm run dev          # :3000

# data
cd server && npm run seed         # admin + Discover articles (safe to re-run)
cd server && npm run demo         # full demo data — LOCAL ONLY

# checks before pushing
cd client && npx tsc --noEmit     # types
cd client && npm run build        # production build
git status --short                # no node_modules, no .env

# production backup
mongodump --uri="<prod URI>" --out=./backup-$(date +%F)
```

### Files you will edit in this guide

| Step | File |
|---|---|
| 7 | `.gitignore` *(create at repo root)* |
| 8 | `server/package.json`, `client/package.json` |
| 9 | `server/src/config/db.js` |
| 10 | `server/src/app.js` |
| 12 | `server/.env` |
| 16–18 | Render dashboard (no files) |
