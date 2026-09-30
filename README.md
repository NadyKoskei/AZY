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
| Map | Leaflet.js |
| Deployment | Render |

---

## Features

- **Profiles & Portfolios** — artists build a public creative profile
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
- Node.js v18+
- MongoDB Atlas account
- Render account (for deployment)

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
MONGODB_URI=your_mongodb_atlas_uri
JWT_SECRET=your_jwt_secret
CLIENT_ORIGIN=http://localhost:3000
PORT=5000
```

Create a `.env.local` file in `/client`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

### Run Locally

```bash
# Start backend (from /server)
npm run dev

# Start frontend (from /client)
npm run dev
```

Frontend runs on `http://localhost:3000` — backend on `http://localhost:5000`.

> The frontend **must** run on port 3000, because that is the origin listed in
> the backend's `CLIENT_ORIGIN`. If port 3000 is busy Next.js silently falls
> back to 3001 and every API call is then blocked by CORS. Free the port, or
> change `CLIENT_ORIGIN` in `server/.env` to match.

> **Correction to README.md:** The README says “Render Static Site”. That will
> not work. This project uses Next.js middleware in `client/proxy.ts`, and the
> build output confirms it runs as middleware (`ƒ Proxy (Middleware)`). Several
> routes are also server-rendered or dynamic, including `/collectives/[id]`,
> `/marketplace/[id]`, `/portfolio/[userId]`, and `/profile/[userId]`. A
> static site has no server to run that middleware or dynamic rendering, so auth
> redirects and those pages would silently break. Use a Render Web Service
> instead.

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

> **Before deploying:** delete these demo accounts or change their passwords.
> `azy123` is deliberately weak for local convenience. Note the registration
> endpoint still enforces an 8-character minimum (NFR-01) — the demo script
> writes to the database directly, which is the only reason a shorter password
> is possible.

---

## Project Structure

```
azy-platform/
├── client/          # Next.js frontend
│   └── app/
│       ├── components/
│       └── pages/
└── server/          # Express.js backend
    ├── controllers/
    ├── middleware/
    ├── models/
    └── routes/
```

---

## Authors

**Koskei Nady Cherotich** • 
Nairobi, 2026