# AZY Platform

> Where Kenya's creatives find each other.

A secure web platform connecting artists, collectives, creative spaces, and art enthusiasts across Kenya. Built as a final year project for BSc (Hons) Cyber Security and Networking.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js (React) + Tailwind CSS |
| Backend | Node.js + Express.js |
| Database | MongoDB Atlas |
| Auth | JWT via HttpOnly cookies |
| Media | Cloudinary (photos + video) |
| Map | Leaflet.js + Esri World Street Map / World Imagery tiles |
| Animation | Motion |

---

## Features

- **Profiles & Portfolios** — artists build a public creative profile
- **Media uploads** — upload photos and video to a private library on your
  profile, then choose what to post. Files live in Cloudinary; MongoDB stores
  only the URL, so video actually plays in the browser
- **Collectives** — groups manage members and post events
- **Creative Spaces** — venues list their spaces on an interactive map
- **Canverses** — scrollable visual gallery of shared artworks
- **Converse** — public art conversation feed
- **Marketplace** — artists list works for sale; buyers send enquiries
- **Discover** — curated content on art styles and movements
- **Admin Panel** — user management and content moderation

---

## Getting Started

### Prerequisites
- Node.js v20+
- A MongoDB Atlas account (free tier is enough)
- A Cloudinary account (free tier is enough) — for photo and video uploads

### Installation

```bash
# Clone the repo
git clone https://github.com/your-username/azy-platform.git
cd azy-platform

# Install backend dependencies
cd server && npm install

# Install frontend dependencies
cd ../client && npm install
```

### Environment Variables

Create a `.env` file in `/server`:

```env
# The /azy on the end is the DATABASE NAME. Leave it out and the driver
# silently writes everything to a database called `test`.
MONGODB_URI=mongodb+srv://USER:PASS@CLUSTER.mongodb.net/azy?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret
CLIENT_ORIGIN=http://localhost:3000
PORT=5000
NODE_ENV=development

# Cloudinary dashboard -> Settings -> API Keys
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLOUDINARY_FOLDER=azy
```

`server/.env.example` is the full annotated template — copy it to `server/.env`
and fill in the values.

Create a `.env.local` file in `/client`:

```env
AZY_API_URL=https://azy-b6qn.onrender.com
```

The browser calls the frontend's `/api` path, and Next.js rewrites those
requests to this backend. For local backend development, change the value to
`http://localhost:5000`. Set `AZY_API_URL` in the frontend host's environment
before building. The deployed frontend is `https://azy-client.onrender.com`;
set the Render API's `CLIENT_ORIGIN` to
`https://azy-client.onrender.com,http://localhost:3000` to allow production
and local browser access. This is server-side configuration; do not use a
`NEXT_PUBLIC_` prefix.

### Run Locally

```bash
# Start backend (from /server)
npm run dev

# Start frontend (from /client)
npm run dev
```

Frontend runs on `http://localhost:3000`. The local environment file connects
it through Next.js to the deployed API at `https://azy-b6qn.onrender.com`; use
`http://localhost:5000` instead when running the backend locally.

> The frontend **must** run on port 3000, because that is the origin listed in
> the backend's `CLIENT_ORIGIN` when testing from localhost. If port 3000 is
> busy Next.js silently falls back to 3001 and API calls are blocked by CORS.
> Free the port, or add the new origin to `CLIENT_ORIGIN` in the Render
> dashboard.

> **When you deploy the frontend:** it must go on a host that runs a Node server,
> not a static-file host. `client/proxy.ts` is Next.js middleware, and
> `/collectives/[id]`, `/marketplace/[id]`, `/portfolio/[userId]` and
> `/profile/[userId]` are server-rendered on demand. A static host has no
> server to run either, so the auth redirects and those four pages would break
> silently. See `execution.md` → Part D.

### Seed data

Two scripts, both safe to re-run — they skip anything that already exists.

```bash
# From /server — creates the first admin + a few Discover articles
npm run seed

# From /server — creates demo accounts and fills every section with content
npm run demo
```

`npm run demo` is the quickest way to see the platform working. It creates one
account per role, all sharing the password `azy123`:

| Email | Role | What it can do |
|---|---|---|
| `azytest@gmail.com` | Admin | **All access** — post to every section, plus `/admin` moderation |
| `artist@azy.test` | Artist | Portfolio, Marketplace listings, Canverses, join collectives |
| `collective@azy.test` | Collective | Owns a collective; posts its events; approves members |
| `space@azy.test` | Space | Owns space listings; posts their events |
| `enthusiast@azy.test` | Enthusiast | Browses everything; posts to Converse only |

Logging in as each one is the clearest way to see the SRS 2.2 rule in action:
every role sees **the same pages**, and only the available *actions* change.

> **Local only.** Never run `npm run demo` against a public deployment —
> delete these accounts or change their passwords first.
> `azy123` is deliberately weak for local convenience. Note the registration
> endpoint still enforces an 8-character minimum (NFR-01) — the demo script
> writes to the database directly, which is the only reason a shorter password
> is possible.

---

## Project Structure

```
AZY/
├── client/                      # Next.js frontend
│   ├── app/
│   │   ├── (app)/               # signed-in pages (route group — not in the URL)
│   │   ├── auth/                # login + register
│   │   ├── components/
│   │   │   ├── home/            # public landing page sections
│   │   │   ├── map/             # Leaflet map (loaded browser-only)
│   │   │   ├── media/           # upload library + file picker
│   │   │   ├── shell/           # signed-in nav + sidebar
│   │   │   └── ui/              # the shared UI kit
│   │   └── globals.css          # theme tokens, grain, motion, Leaflet overrides
│   ├── lib/                     # axios instance, typed API client, session hook
│   ├── types/
│   └── proxy.ts                 # route guard middleware
└── server/                      # Express.js backend
    └── src/
        ├── config/              # db.js, cloudinary.js
        ├── controllers/
        ├── middleware/
        ├── models/
        ├── routes/
        └── utils/
```

See **`execution.md`** for what is left to do and how to run it.

---

## Authors

**Koske Nadi**
Nairobi, 2026