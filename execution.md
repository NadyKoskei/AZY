# AZY — What's left to do

Everything below is **outstanding**. Steps you have already completed have been
removed from this file rather than left ticked off.

The backend is deployed on Render at
`https://azy-b6qn.onrender.com`; the frontend can run locally or be deployed
separately. The local frontend environment is configured to call the Render
API. To run both services locally, set `AZY_API_URL` to
`http://localhost:5000`.

**Stack:** MongoDB Atlas · Express · React (Next.js 16) · Node 24
**Media:** Cloudinary (photos + video) — MongoDB only ever stores the URL.

---

## Before anything else — two things changed under you

**1. Your database was never called `azy`.**
`MONGODB_URI` had no database name on the end of it, so the driver silently
used Atlas's default database, `test`. That is where your old data went.

`server/.env` now ends `.../azy?retryWrites=true&w=majority`, so the app reads
and writes a properly named `azy` database. The seeds below have already been
run against it. Your old `test` database is untouched if you ever need it.

**2. `next-cloudinary` was installed in the server by mistake.**
It is a React component library for Next.js and cannot run inside Express. It
has been removed and replaced with `cloudinary` (the official Node SDK) and
`multer` (which parses the uploaded file out of the request).

---

# Part A — Run it locally

## Step 1 — Install dependencies [NADYDONE]

Only the server changed, but run both to be safe.

```bash
cd ~/MyProjects/AZY/server && npm install
cd ~/MyProjects/AZY/client && npm install
```

## Step 2 — Start both servers [NADYDONE]

Two terminals, both left running:

```bash
# terminal 1 — the API
cd ~/MyProjects/AZY/server && npm run dev     # http://localhost:5000

# terminal 2 — the frontend
cd ~/MyProjects/AZY/client && npm run dev     # http://localhost:3000
```

Open <http://localhost:3000>.

> **The frontend must be on port 3000.** It is the value of `CLIENT_ORIGIN` in
> `server/.env`. If 3000 is busy, Next.js quietly uses 3001 and every API call
> then fails CORS with a confusing browser error. Either free port 3000, or
> change `CLIENT_ORIGIN` to match.

## Step 3 — Log in and click through every section [NADYDONE]

All demo passwords are `azy123`.

| Email | Role | What only this role can do |
|---|---|---|
| `azytest@gmail.com` | admin | everything, plus `/admin` |
| `artist@azy.test` | artist | post to Canverses, keep a portfolio, sell |
| `collective@azy.test` | collective | create a collective, post events |
| `space@azy.test` | space | list a space on the map, post events |
| `enthusiast@azy.test` | enthusiast | browse everything, post to Converse |

Your real admin is `azyplatform@gmail.com` / `IN@creative22`.
**Change that password the first time you log in.**

## Step 4 — Test the new upload flow  ← the thing to check first  [NADYDONE]

This is the headline change, so verify it before anything else.

1. Log in as `artist@azy.test`.
2. Account menu (top right) → **Upload media**.
3. Drag in a photo **and a video**. Watch the progress bar.
4. Confirm the video tile shows a play badge and a duration.
5. Click **Post** on the video → choose **Canverses** → **Post it**.
6. Go to `/canverses`. **The video should play in the feed.** That is the whole
   point of bringing Cloudinary in — MongoDB only holds the URL.
7. Back on your profile, the tile now shows a green "Canverses" chip. Click it
   to take the post down again.
8. Try to delete a file while it is still posted → it should refuse and tell
   you to unpublish first.

If the upload fails with a 502, the cause is almost always the Cloudinary keys
in `server/.env`. Check them against your Cloudinary dashboard → Settings →
API Keys.

## Step 5 — Test the map

Go to `/spaces/map`.

- The tiles should look like a modern map app, not plain OpenStreetMap.
- Press **Near me** → the browser asks permission → a blue pulsing dot appears
  with a lighter accuracy ring around it.
- The zoom buttons are bottom-right; the Map/Satellite toggle is bottom-left.
- Click a pin → an info card with a **Directions** button.
- Type in the search box and use the type chips to filter.

> Geolocation needs either `localhost` or HTTPS. It works on
> `http://localhost:3000`, but **not** if you open the site by your machine's
> LAN IP (e.g. `http://192.168.1.5:3000`) — browsers block it there. If you
> want to demo on a phone, use `npx localtunnel --port 3000` or similar.

---

# Part B — Things only you can do

## Step 6 — Replace the placeholder content on the landing page  **[DO THIS]**

Three places state things that are not true. An examiner will check.

| File | What to fix |
|---|---|
| `client/app/components/home/HeroSection.tsx` | The stats (`1,200+ creatives`, `340+ spaces`, `80+ collectives`, `47 counties`) are invented. Replace with real counts, or reword so they do not read as measurements. |
| `client/app/components/home/FeaturedCreativesSection.tsx` | The three "featured" people are fictional. Either caption the section as illustrative, or swap in real consenting accounts. |
| `client/app/components/home/ContactSection.tsx` | The phone number is `0700 000 000`. Put a real one in, or remove the card. |

Each of those files carries a `NOTE FOR YOU:` comment at the top saying the
same thing, so you cannot miss them while editing.

## Step 7 — Change the admin password  **[DO THIS]**

`IN@creative22` is written in plain text in `server/.env`, in `Info.md`, and in
this file. Log in as `azyplatform@gmail.com`, change it, and then delete the
`SEED_ADMIN_PASSWORD` line from `server/.env`.

## Step 8 — Decide what happens to `Info.md`  **[DO THIS]**

`Info.md` contains your live database password, your JWT secret and your
Cloudinary API secret in plain text. The root `.gitignore` does list it, so it
is not in the repository — but confirm that before you submit anything:

```bash
cd ~/MyProjects/AZY
git ls-files | grep -i info.md     # must print NOTHING
```

If it prints `Info.md`, it was committed at some point and the secrets are in
your git history. In that case rotate all three credentials (new Atlas
password, new JWT secret, new Cloudinary key) rather than just deleting the
file.

## Step 9 — Stop tracking `node_modules`  **[DO THIS — 2 commands]**

`server/node_modules` is currently **committed to git** — about 3,000 files.
The `.gitignore` rules were added afterwards, and git keeps tracking files it
already knows about.

```bash
cd ~/MyProjects/AZY
git rm -r --cached server/node_modules client/node_modules
git commit -m "chore: stop tracking node_modules"
```

Then confirm it worked:

```bash
git ls-files | grep -c node_modules      # must print 0
```

## Step 10 — Back up the database before your demo  **[DO THIS]**

Atlas's free tier takes **no automatic snapshots at all**. If you drop a
collection the night before submitting, it is simply gone.

```bash
# one-off install
sudo apt install mongodb-database-tools

# run this the night before any demo
mongodump --uri="mongodb+srv://cherotichnady_db_user:dikOYteJXfPMrnSt@azydev.m2bac8o.mongodb.net/azy" \
  --out=./backup-$(date +%F)
```

Restore with `mongorestore --uri="..." ./backup-YYYY-MM-DD`.

---

# Part C — Checks before you submit

Run all four. Each one catches something the others don't.

```bash
cd ~/MyProjects/AZY/client && npx tsc --noEmit    # types — must be silent
cd ~/MyProjects/AZY/client && npm run build       # production build must pass
cd ~/MyProjects/AZY && git status --short         # no node_modules, no .env, no Info.md
cd ~/MyProjects/AZY/server && npm run dev         # must print "[db] connected to MongoDB (azy)"
```

And by hand, in a fresh private window:

1. Register a brand-new account → lands on the dashboard.
2. **Hard refresh.** Still signed in? → the auth cookie works.
3. Visit `/dashboard` while signed out → redirected to
   `/auth/login?next=/dashboard`. This proves `client/proxy.ts` is running.
4. Upload a photo and a video → post the video to Canverses → confirm it plays.
5. Log in as a non-admin → `/admin` redirects to `/dashboard`.
6. Log in as the admin → `/admin` loads, and you can suspend a user.
7. Post to Converse with a photo attached → it appears in the feed.
8. `/spaces/map` → pins render, "Near me" works.
9. Log out → `/dashboard` redirects to login.

### Rate limiting still works (your security requirement, NFR-02)

```bash
# the 21st attempt must return 429
for i in $(seq 1 21); do curl -s -o /dev/null -w "%{http_code} " -X POST \
  http://localhost:5000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"nobody@x.com","password":"wrong"}'; done; echo
```

---

# Part D — Deploying the frontend

The API and frontend are deployed on Render:

- Frontend: `https://azy-client.onrender.com`
- API: `https://azy-b6qn.onrender.com`

The frontend is a Node.js Web Service and uses a Next.js rewrite to proxy API
requests. Keep the frontend origin in the Render API's `CLIENT_ORIGIN`.

### What has to change

| Setting | Local (now) | Deployed |
|---|---|---|
| `NODE_ENV` | `development` | `production` |
| `CLIENT_ORIGIN` (Render API setting) | `http://localhost:3000` for local frontend testing | `https://azy-client.onrender.com,http://localhost:3000` |
| `PORT` (Render API setting) | `5000` locally | managed by Render |
| `AZY_API_URL` (frontend setting) | `https://azy-b6qn.onrender.com` | `https://azy-b6qn.onrender.com` |
| `JWT_SECRET` (Render API setting) | not used by local frontend | a **strong, unique production secret** |

`NODE_ENV=production` is load-bearing. The backend sets the auth cookie as
`Secure` in production. The browser now sees API requests at the frontend's
own `/api` path, and Next.js forwards them to Render, so the cookie belongs to
the frontend origin and the route guard can read it.

### Deployment steps

1. In the Render API's environment settings, ensure `NODE_ENV=production`,
   `JWT_SECRET` is a newly generated secret, and set `CLIENT_ORIGIN` to
   `https://azy-client.onrender.com,http://localhost:3000`. Keep `PORT` managed
   by Render. The API health check is
   `https://azy-b6qn.onrender.com/api/health`.
2. **Deploy the frontend** with root directory `client`, build command
   `npm install && npm run build`, start command `npm start`.
   Set `AZY_API_URL=https://azy-b6qn.onrender.com` before the build. Next.js
   uses it in the server rewrite from `/api/*` to the backend; changing it
   requires a new build/deploy.
3. If the frontend's Render URL changes, update the API's `CLIENT_ORIGIN` to
   that exact origin (no trailing slash). `server/src/app.js` splits the
   comma-separated setting, so local testing can remain allowed too.

### Two things that are easy to get wrong

- **It must be a Web Service, not a Static Site.** `client/proxy.ts` is Next.js
  middleware and four routes are server-rendered on demand. A static host has
  no server to run either, so auth redirects and the dynamic pages break
  silently.
- **Atlas Network Access.** Most free hosting tiers have no fixed outbound IP,
  so you have to allow `0.0.0.0/0`. The database still requires the username
  and password — but say so explicitly in your dissertation's limitations
  section rather than leaving it unexplained.

### Admin account in production

Registration refuses `role: "admin"` on purpose (`authController.js`), so the
seed script is the only way one exists:

```bash
cd ~/MyProjects/AZY/server
MONGODB_URI="<production URI>" SEED_ADMIN_EMAIL="azyplatform@gmail.com" \
  SEED_ADMIN_PASSWORD="<a new strong password>" npm run seed
```

**Never run `npm run demo` against production.** It writes five accounts with
the 6-character password `azy123`, bypassing the 8-character registration
minimum (NFR-01). Five known accounts with a known weak password on a public
URL is an open door.

---

# Appendix — Is the free tier enough for 50 users?

**Comfortably, yes**, and Cloudinary does not change that — because MongoDB
still only stores URLs, never image or video bytes.

| Metric | Atlas M0 limit | Projected at 50 users |
|---|---|---|
| Storage | 512 MB | ~5–8 MB |
| Collections | 500 | 13 |
| Connections | 500 | ~10 (capped in `config/db.js`) |
| Throughput | ~100 ops/sec | an order of magnitude below |

You would need somewhere north of 3,000 active users to approach the 512 MB
ceiling.

**Cloudinary's free tier** gives you 25 credits/month ≈ 25 GB of bandwidth or
25 GB of storage. The 50MB-per-file cap in `server/src/routes/mediaRoutes.js`
is what keeps you inside it. If you start running low, lower that cap before
anything else.

### Three honest caveats for your limitations section

1. **Search does collection scans.** `searchController.js` uses `$regex` with
   `$options: 'i'`, which cannot use the text indexes the models define. Across
   a few hundred documents this is microseconds. It would matter at ~50,000.
   The indexes are already in place if you ever switch to `$text`.
2. **Some endpoints cap rather than paginate.** Spaces cap at 100, marketplace
   at 60, admin lists at 200, notifications at 50. Converse and Canverses *are*
   properly paginated. Nothing hits a cap at 50 users.
3. **No backups on the free tier** — Step 10. This is the one that could cost
   you real work.

---

## Quick reference

```bash
# run it
cd server && npm run dev          # :5000
cd client && npm run dev          # :3000

# data
cd server && npm run seed         # real admin + Discover articles (safe to re-run)
cd server && npm run demo         # 5 demo accounts + content — LOCAL ONLY

# checks
cd client && npx tsc --noEmit
cd client && npm run build
git status --short

# backup
mongodump --uri="<URI>/azy" --out=./backup-$(date +%F)
```

### Where the new code lives

| Concern | File |
|---|---|
| Cloudinary connection, upload, delete | `server/src/config/cloudinary.js` |
| The upload library record | `server/src/models/Media.js` |
| Upload / publish / unpublish logic | `server/src/controllers/mediaController.js` |
| Routes + the 50MB multer limit | `server/src/routes/mediaRoutes.js` |
| "Upload media" profile section | `client/app/components/media/MediaStudio.tsx` |
| Reusable "pick a file" form control | `client/app/components/media/MediaPicker.tsx` |
| Renders a photo *or* a playable video | `MediaFrame` in `client/app/components/ui/index.tsx` |
| The map | `client/app/components/map/SpacesMap.tsx` |
| Theme, grain, motion tokens, Leaflet overrides | `client/app/globals.css` |
