# AZY Platform — System Architecture

**Stack:** MERN (MongoDB, Express.js, React, Node.js)  
**Author:** Koskei Nady Cherotich

---

## 1. Architecture Overview

Three-tier client-server architecture. The client talks only to the backend via REST API over HTTPS. The database is never directly accessible from the client.

```
Client (React/Next.js)
       ↕ HTTPS / REST API
Backend (Node.js + Express.js)
       ↕ Mongoose (internal only)
Database (MongoDB Atlas)
```

---

## 2. Frontend — React / Next.js

- **Routing:** Next.js App Router (`app/` directory)
- **HTTP requests:** Axios — sends all requests with cookies included automatically
- **Auth:** JWT stored in HttpOnly cookie — JavaScript cannot read it (XSS protection)
- **Route protection:** `middleware.ts` reads JWT before any page renders; redirects if unauthenticated or wrong role
- **Map:** Leaflet.js — loaded with dynamic import (`ssr: false`) because it requires `window`
- **Styling:** Tailwind CSS — red/green on black/white theme

### Key Pages

| Page | Path | Who |
|------|------|-----|
| Home | `/` | Public |
| Register | `/register` | Public |
| Login | `/login` | Public |
| Dashboard (shared) | `/dashboard` | Artist, Space, Enthusiast |
| Collective Dashboard | `/collective/dashboard` | Collective |
| Admin | `/admin` | Admin only |
| Profile | `/profile/[userId]` | All |
| Portfolio | `/portfolio/[userId]` | All |
| Collectives | `/collectives` | All |
| Space Directory | `/spaces` | All |
| Map | `/spaces/map` | All |
| Events | `/events` | All |
| Discover | `/discover` | All |
| Canverses | `/canverses` | All |
| Marketplace | `/marketplace` | All |
| Converse | `/converse` | All |

---

## 3. Backend — Node.js + Express.js

### Middleware Stack (runs in this order on every request)

| # | Middleware | What it does |
|---|-----------|-------------|
| 1 | `express.json()` | Parses incoming JSON body |
| 2 | `cors()` | Restricts which origins can call the API |
| 3 | `helmet()` | Sets secure HTTP headers |
| 4 | `express-validator` | Validates and sanitises all inputs; rejects invalid with 400 |
| 5 | `verifyToken()` | Checks JWT from cookie; attaches user to `req.user` |
| 6 | `checkRole(role)` | Compares `req.user.role` to required role; rejects with 403 |

### API Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Login, return JWT |
| GET | `/api/users/:id` | Auth | Get public profile |
| PUT | `/api/users/:id` | Owner | Update own profile |
| POST | `/api/portfolios` | Artist | Upload portfolio item |
| GET | `/api/portfolios/:userId` | Auth | View portfolio |
| POST | `/api/collectives` | Collective | Create collective |
| POST | `/api/collectives/:id/members` | Collective Admin | Accept/reject member |
| POST | `/api/memberships/request` | Artist | Request to join collective |
| POST | `/api/spaces` | Space | Create space listing |
| GET | `/api/spaces` | Auth | Get all spaces |
| GET | `/api/spaces/nearby` | Auth | Get spaces by location radius |
| POST | `/api/events` | Collective, Space | Create event |
| GET | `/api/events` | Auth | Get all events |
| GET | `/api/notifications` | Auth | Get user notifications |
| GET | `/api/admin/users` | Admin | Get all users |
| DELETE | `/api/admin/users/:id` | Admin | Delete user |
| POST | `/api/converse` | Auth | Create post |
| GET | `/api/converse` | Auth | Get paginated feed |
| POST | `/api/converse/:id/reply` | Auth | Reply to post |
| DELETE | `/api/converse/:id` | Owner, Admin | Delete post |
| GET | `/api/canverses` | Auth | Get artwork feed |
| POST | `/api/canverses` | Artist | Share artwork image |
| POST | `/api/marketplace` | Artist | Create listing |
| GET | `/api/marketplace` | Auth | Browse listings |
| GET | `/api/marketplace/:id` | Auth | Single listing detail |
| PUT | `/api/marketplace/:id` | Owner | Update listing |
| DELETE | `/api/marketplace/:id` | Owner, Admin | Delete listing |
| POST | `/api/marketplace/:id/enquiry` | Auth | Submit enquiry |
| GET | `/api/discover` | Auth | Get Discover content |
| POST | `/api/discover` | Admin | Create Discover entry |
| PUT | `/api/discover/:id` | Admin | Update Discover entry |
| DELETE | `/api/discover/:id` | Admin | Delete Discover entry |

---

## 4. Database — MongoDB Atlas

Cloud-hosted MongoDB. All relationships use ObjectId references between documents. Mongoose enforces schema validation at the application layer.

### Collections

| Collection | Key Fields | Purpose |
|-----------|-----------|---------|
| `Users` | `_id`, `name`, `email`, `passwordHash`, `role`, `createdAt` | All registered users |
| `Profiles` | `_id`, `userId` (ref), `bio`, `location`, `socialLinks`, `profileImage` | Extended profile data |
| `Portfolios` | `_id`, `userId` (ref), `title`, `mediaUrl`, `mediaType`, `description` | Artist portfolio items |
| `Collectives` | `_id`, `ownerId` (ref), `name`, `description`, `category`, `logoUrl` | Creative organisations |
| `Memberships` | `_id`, `userId` (ref), `collectiveId` (ref), `status`, `requestedAt`, `approvedAt` | Artist ↔ Collective links |
| `Spaces` | `_id`, `ownerId` (ref), `name`, `description`, `address`, `coordinates`, `contactInfo` | Creative venue listings |
| `Events` | `_id`, `creatorId` (ref), `creatorType`, `title`, `description`, `date`, `location`, `spaceId` (ref) | Events from collectives/spaces |
| `Notifications` | `_id`, `userId` (ref), `message`, `type`, `isRead`, `createdAt` | In-platform alerts |
| `ConversePost` | `_id`, `authorId` (ref), `content`, `likes`, `replies[]`, `createdAt` | Conversation posts + nested replies |
| `Canverses` | `_id`, `artistId` (ref), `imageUrl`, `caption`, `likes`, `createdAt` | Artwork images shared to feed |
| `MarketplaceListings` | `_id`, `artistId` (ref), `title`, `description`, `imageUrls[]`, `price`, `currency`, `status`, `enquiries[]` | Artwork for sale + embedded enquiries |
| `DiscoverContent` | `_id`, `title`, `category`, `body`, `imageUrl`, `createdBy` (ref), `createdAt` | Curated educational content |

### Key Relationships

- **Users → Profiles:** one-to-one ref (keeps Users collection lean for auth queries)
- **Users → Portfolios:** one-to-many ref (each portfolio item is a separate document)
- **Users ↔ Collectives:** many-to-many via `Memberships` collection (tracks status, timestamps)
- **Events → Spaces:** optional ref — space-linked events can be pinned on the map
- **MarketplaceListings → Enquiries:** embedded subdocument array (enquiries live inside the listing)
- **ConversePost → Replies:** embedded subdocument array (replies live inside the post)

---

## 5. Security

| Layer | Mechanism | Detail |
|-------|-----------|--------|
| Frontend | HttpOnly cookie | JWT inaccessible to JavaScript — prevents XSS token theft |
| Frontend | `proxy.ts` | Reads JWT and redirects before page renders (named `middleware.ts` before Next.js 16) |
| Transport | HTTPS | Required in production; `utils/token.js` switches the cookie to `Secure` + `SameSite=None` only when `NODE_ENV=production` |
| Backend | `verifyToken()` | Rejects missing, expired, or tampered tokens |
| Backend | `checkRole()` | RBAC — checks role against endpoint requirement |
| Backend | `express-validator` | Sanitises all inputs — prevents injection attacks |
| Backend | `bcryptjs` | Hashes passwords before storage; plaintext never saved |
| Backend | `express-rate-limit` | 20 auth attempts per IP per 15 min; 60 uploads per IP per hour |
| Backend | `multer` fileFilter | Rejects anything that is not `image/*` or `video/*`, and caps files at 50MB |
| Media | Server-side upload | Cloudinary credentials live only on the server; the browser posts the file to Express, which forwards it. No signed upload keys reach the client |
| Database | IP whitelist | Atlas Network Access list. Locally this is the developer's own IP |
| Database | Encryption at rest | Atlas encrypts all stored data with AES-256 by default |

---

## 6. Technology Stack

| Technology | Layer | Role |
|-----------|-------|------|
| Next.js (React) | Frontend | App framework with file-based routing |
| Tailwind CSS | Frontend | Utility CSS — red/green/black/white theme |
| Axios | Frontend | HTTP client with cookie support |
| Leaflet.js | Frontend | Interactive map for space discovery (CARTO / Esri tiles, no API key) |
| Motion | Frontend | Transitions, layout animations and scroll reveals |
| Node.js | Backend | Server-side JavaScript runtime |
| Express.js | Backend | REST API routing and middleware |
| Mongoose | Backend | MongoDB ODM — schemas and queries |
| bcryptjs | Backend | Password hashing |
| jsonwebtoken | Backend | JWT generation and verification |
| express-validator | Backend | Input validation and sanitisation |
| dotenv | Backend | Environment variable management |
| multer | Backend | Parses the uploaded file out of a multipart request |
| cloudinary | Backend | Stores and serves photos and video over a CDN |
| MongoDB Atlas | Database | Cloud-hosted document database |
| Cloudinary | Media store | Holds the binary files; MongoDB holds only their URLs |

---

## 7. Media storage

MongoDB documents are capped at 16MB and are the wrong place for binary media —
a single phone video would exhaust the whole Atlas free tier. So the two are
split:

| Stored where | What |
|---|---|
| Cloudinary | the actual photo or video file |
| MongoDB (`media` collection) | the URL, Cloudinary's `public_id`, dimensions, duration, size, and where it has been posted |

That split is also what makes video **playable**: Cloudinary serves it from a
CDN with HTTP range requests, which is what an HTML `<video>` element needs in
order to seek and stream. A URL stored in MongoDB and rendered in an `<img>`
would show nothing.

**Uploading and publishing are two separate steps.** A file uploaded on a
user's profile is private to them. Only when they choose a destination does a
`Canverse`, `Portfolio` or `ConversePost` document get created carrying the
same URL. The `postedTo` array on the media document records where, so a file
cannot be deleted out from under a live post.

Role rules are re-checked per destination inside `mediaController.publish()`,
so publishing through the media library cannot become a way around the
`checkRole()` gate on the dedicated routes (SRS 2.2).

---

## 8. Running and deployment

The project runs **locally**: the API on `http://localhost:5000` and the
Next.js frontend on `http://localhost:3000`. All secrets live in `server/.env`
and `client/.env.local`, both git-ignored. `server/.env.example` is the
committed template.

If deployed, the frontend must go on a host that **runs a Node server**, not a
static-file host: `client/proxy.ts` is Next.js middleware and four routes are
server-rendered on demand (`/collectives/[id]`, `/marketplace/[id]`,
`/portfolio/[userId]`, `/profile/[userId]`). A static host has no server to run
either, so the auth redirects and those pages would break silently.

See `execution.md` → Part D for the full deployment checklist.
| MongoDB Atlas | External | Backend connects via `MONGODB_URI` environment variable |