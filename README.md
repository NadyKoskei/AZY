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

**Koskei Nady Cherotich** • **Irene Komen**  
Nairobi, 2026