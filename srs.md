# AZY Platform — Software Requirements Specification

**Stack:** MERN (MongoDB, Express.js, React, Node.js)  
**Authors:** Koskei Nady Cherotich • Irene Komen

---

## 1. What the Platform Does

AZY is a web platform that connects Kenya's creative community — artists, collectives, creative spaces, and art enthusiasts — in one secure, centralised space.

---

## 2. User Roles

| Role | Who they are |
|------|-------------|
| **Artist** | Individual creatives who upload portfolios, list artworks, join collectives |
| **Collective** | Art groups that manage members and post events |
| **Creative Space** | Galleries/studios that list their venues and post events |
| **Enthusiast** | Art lovers who browse, follow, and engage |
| **Admin** | Platform moderator with full access |

---

## 3. What's In Scope

- Multi-role registration and JWT authentication
- Profile and portfolio management
- Collective creation and membership management
- Creative space listings with geolocation map
- Event creation and notifications
- Converse — public art conversation feed (Twitter-style)
- Canverses — scrollable visual artwork gallery
- Marketplace — artwork listings with enquiry contact
- Discover — curated educational art content
- Admin moderation panel

**Not in this version:** payment processing, event ticketing, space booking, mobile app.

---

## 4. Functional Requirements

| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| FR-01 | Registration | Users register with email, password, and a chosen role | High |
| FR-02 | Authentication | JWT-based login grants role-specific access | High |
| FR-03 | RBAC | Features and data restricted by user role | High |
| FR-04 | Profile Management | All users can create and update their profile | High |
| FR-05 | Portfolio | Artists upload and display a portfolio of works | High |
| FR-06 | Collective Management | Collectives create a profile and manage members | High |
| FR-07 | Membership Linking | Artists request to join collectives; admins approve/reject | High |
| FR-08 | Space Listings | Creative Spaces list their venue with location and contact | High |
| FR-09 | Events | Collectives and Spaces create and publish events | Medium |
| FR-10 | Notifications | Users get in-platform alerts for new events from followed accounts | Medium |
| FR-11 | Geolocation Map | Map showing creative spaces within a geographic radius | Medium |
| FR-12 | Admin Dashboard | Admin manages users and moderates all content | High |
| FR-13 | Search | Search across artists, spaces, events, listings, and posts | Medium |
| FR-14 | Activity Feed | Personalised feed of updates from followed users and spaces | Low |
| FR-15 | Converse | Public Twitter-style feed for short art-focused posts and replies | High |
| FR-16 | Canverses | Scrollable visual gallery of artwork images shared by users | High |
| FR-17 | Marketplace — List | Artists create artwork listings with title, images, and price | High |
| FR-18 | Marketplace — Browse | All users browse and search listings by keyword or price | High |
| FR-19 | Marketplace — Contact | Users send an in-platform enquiry to a listing artist | Medium |
| FR-20 | Discover | Curated, admin-managed content on art styles and disciplines | Medium |

---

## 5. Non-Functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| NFR-01 | Security | Passwords hashed with bcrypt; JWT uses strong keys and short expiry |
| NFR-02 | Security | All traffic over HTTPS |
| NFR-03 | Security | Input validation and sanitisation on every API endpoint |
| NFR-04 | Performance | Standard API responses return within 2 seconds under normal load |
| NFR-05 | Scalability | Schema designed to grow without structural changes |
| NFR-06 | Usability | Fully responsive on desktop and mobile |
| NFR-07 | Reliability | 99% uptime target on Render deployment |
| NFR-08 | Maintainability | Modular codebase — routes, controllers, models, middleware separated |
| NFR-09 | Compatibility | Renders correctly on Chrome, Firefox, Safari, and Edge |

---

## 6. Key Use Cases

| Use Case | Actor | Summary |
|----------|-------|---------|
| Register account | Guest | Submit form with role → account created |
| Login | All | Submit credentials → JWT cookie returned |
| Manage profile | All | Create or update personal profile |
| Upload portfolio | Artist | Add and manage creative work samples |
| Create collective | Collective | Set up collective profile and manage members |
| Join collective | Artist | Request membership → collective admin approves/rejects |
| List creative space | Space | Create venue listing visible on map and directory |
| Post event | Collective, Space | Create event; followers get notified |
| Browse map | All | Open Leaflet map and discover nearby creative spaces |
| Admin moderation | Admin | Review content and manage user accounts |
| Post to Converse | All | Write short text post to the art conversation feed |
| Browse Canverses | All | Scroll visual gallery of shared artworks |
| List artwork | Artist | Create Marketplace listing with images and price |
| Browse Marketplace | All | Search listings; send enquiry to artist |
| Explore Discover | All | Browse curated art education content |