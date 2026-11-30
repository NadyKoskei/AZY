# AZY Platform

> Where Kenya's creatives find each other.

A secure web platform connecting artists, collectives, creative spaces, and art enthusiasts across Kenya. Built as a final year project for BSc (Hons) Cyber Security and Networking.

---


## Getting Started

### Minimum system requirements

- 64-bit Windows, macOS, or Linux
- 2-core CPU
- 4 GB RAM (8 GB recommended when running both development servers)
- 2 GB free disk space for the source, dependencies, and build output
- Node.js v20.9 or later and npm
- Internet access to install dependencies and connect to MongoDB Atlas and
  Cloudinary
- A modern browser

MongoDB Atlas and Cloudinary accounts are required. The API connects to MongoDB
when it starts, and Cloudinary credentials are required by the server even if
you do not plan to upload media.

### Installation

```bash
# Get the source code
git clone https://github.com/NadyKoskei/AZY.git
cd AZY

# Install backend dependencies
cd server
npm ci

# Install frontend dependencies
cd ../client
npm ci
```

### Configure environment

Create the backend environment file from the supplied template:

```bash
cd ../server
cp .env.example .env
```

Edit `server/.env` and provide:

- `MONGODB_URI`: your MongoDB connection string, including the database name
  `azy`. In MongoDB Atlas, allow your development machine's IP address.
- `JWT_SECRET`: a private random secret. Generate one with
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
- `CLIENT_ORIGIN=http://localhost:3000`
- `PORT=5000` and `NODE_ENV=development`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
  `CLOUDINARY_API_SECRET` from your Cloudinary account. Keep these values
  private.

The template also contains optional seed-account settings. Set your own
`SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` before creating an admin account.
Never commit either `.env` file or share its secrets.

After editing `server/.env`, create `client/.env.local` so the frontend sends
API requests to your local backend:

```bash
cd ../client
printf 'AZY_API_URL=http://localhost:5000\n' > .env.local
```

The browser calls the frontend's `/api` path, and Next.js rewrites requests to
the API origin in `AZY_API_URL`. Set this variable explicitly for local use;
do not use a `NEXT_PUBLIC_` prefix.

### Run Locally

Open two terminals from the repository root. Start the backend in the first:

```bash
cd server
npm run dev
```

Start the frontend in the second:

```bash
cd client
npm run dev
```

Open `http://localhost:3000` in a browser. The backend health endpoint is
`http://localhost:5000/api/health`; it should return JSON with `"status":"ok"`.
Create an account through the registration page to use the application.

The frontend normally uses port 3000. If it starts on another port, update
`CLIENT_ORIGIN` in `server/.env` to match that origin and restart the backend.

### Optional database seed

To create an administrator and starter Discover articles, set
`SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` to your own values in
`server/.env`, then run this from the repository root:

```bash
cd server
npm run seed
```

The seed command is safe to re-run; it skips existing records. Do not use
default or test credentials on a public database.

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

## Authors

**Koskei Nady**
Nairobi, 2026