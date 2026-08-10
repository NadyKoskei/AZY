# Software Requirements Specification
## AZY Platform
*A Secure Web-Based Platform for Kenyan Creatives*

**Authors:** Koskei Nady Cherotich, Irene Komen

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the functional and non-functional requirements for AZY Platform — a secure, web-based platform designed to connect artists, collectives, creative spaces, and art enthusiasts in Kenya. It serves as the formal basis for system design, development, and testing.

### 1.2 Scope
AZY Platform is a multi-role information system built on the MERN stack (MongoDB, Express.js, React, Node.js). All registered users — regardless of role — share the same core experience: the same dashboard shell, the same Marketplace, the same Converse feed, and the same Discover page. What differs by role is **what a user is permitted to create or post into those shared spaces**, not which pages they can see.

The platform supports:
- Multi-role user registration and JWT-based authentication
- Profile and portfolio management for individual artists
- Collective creation, management, and membership linking
- Creative space listings with geolocation-based discovery
- Event creation, publishing, and notification
- Converse — a shared, public art-focused conversation feed
- Canverses — a shared, scrollable visual artwork gallery feed
- Marketplace — a shared artwork listing space, populated only by artists
- Discover — a shared curated educational section
- Admin moderation and system management

The system will not support payment processing, event ticketing, or space booking in this version.

### 1.3 Intended Audience
Developers (Koskei Nady Cherotich and Irene Komen), the academic supervisor, and any future developers who may extend the system.

### 1.4 Definitions and Acronyms

| Term | Definition |
|---|---|
| SRS | Software Requirements Specification |
| MERN | MongoDB, Express.js, React, Node.js |
| JWT | JSON Web Token — used for stateless authentication |
| RBAC | Role-Based Access Control — governs *posting* rights, not page visibility |
| API | Application Programming Interface |
| RESTful | Representational State Transfer |
| FR | Functional Requirement |
| NFR | Non-Functional Requirement |
| Converse | Shared, Twitter-like art conversation feed, visible to and postable by all authenticated users |
| Canverses | Shared, visual scrollable gallery feed |
| Marketplace | Shared listing space; browsable by all, but listings can only be created by Artist users |
| Discover | Shared curated educational section; browsable by all, editable by Admin only |

---

## 2. Overall System Description

### 2.1 Product Overview
AZY Platform is a centralised digital platform addressing fragmentation in Kenya's creative industry. All user types log into **one shared platform** — there is no separate app or view per role. Everyone sees the same Marketplace, the same Converse feed, the same Canverses gallery, and the same Discover page. Roles determine *authorship permissions* within those shared spaces, not access to separate ones.

### 2.2 User Roles and Shared vs. Role-Specific Behaviour

| Role | Shared Access (same as everyone) | Role-Specific Posting Rights |
|---|---|---|
| **Artist** | Dashboard, Marketplace, Converse, Canverses, Discover | Upload portfolio items; create Marketplace listings; share to Canverses; request to join a Collective |
| **Collective** | Dashboard, Marketplace, Converse, Canverses, Discover | Created by a user who becomes the Collective Admin; can post events/announcements *for that specific collective*; manages membership requests |
| **Creative Space** | Dashboard, Marketplace, Converse, Canverses, Discover | Creates and manages its own space listing; posts events *for that specific space* |
| **Enthusiast** | Dashboard, Marketplace, Converse, Canverses, Discover | Browses only — no content-creation rights beyond Converse posting |
| **Admin** | Same shared views, plus moderation tools | Full moderation across all sections; manages Discover content |

**Key clarification:** A Collective is not a separate account type with its own private dashboard — it is an entity *created by* a user, who then acts as that Collective's admin. That user can post events or announcements attached to their specific collective, but they still see and use the same shared Marketplace, Converse, Canverses, and Discover pages as everyone else. The same logic applies to Creative Spaces.

### 2.3 Assumptions and Constraints
- Users are assumed to have access to a modern web browser and a stable internet connection.
- The platform will be deployed on Render for both frontend and backend services.
- The system is scoped for use within Kenya.
- Development is constrained to one semester; payment processing, ticketing, and booking are deferred to future versions.
- The Marketplace facilitates discovery and contact only; transactions occur outside the platform.

---

## 3. Functional Requirements

| ID | Requirement | Description | Priority |
|---|---|---|---|
| FR-01 | User Registration | Users register with a unique email, password, and selected role (Artist, Collective, Creative Space, Enthusiast). | High |
| FR-02 | Multi-Role Authentication | Users authenticate via JWT; all roles land on the same shared dashboard shell after login. | High |
| FR-03 | Role-Based Access Control | RBAC governs which actions (posting, creating listings, moderating) a role may perform — not which pages are visible. | High |
| FR-04 | Profile Management | All users create, view, and update their personal profiles. | High |
| FR-05 | Portfolio Management | Artist users upload, display, and manage a portfolio, visible on the shared platform. | High |
| FR-06 | Collective Creation & Management | Any user can create a Collective and becomes its admin; manages its description and membership list. | High |
| FR-07 | Membership Linking | Individual artists request to join a Collective; the Collective admin accepts or rejects. | High |
| FR-08 | Creative Space Listings | Creative Space users create and manage listings (location, description, contact details) shown in the shared directory. | High |
| FR-09 | Event Creation & Listing | Collective admins and Creative Space users post events tied to their specific collective/space; all events appear on the shared Events page. | Medium |
| FR-10 | Event Notifications | In-platform notifications sent when new events are posted by collectives/spaces a user follows. | Medium |
| FR-11 | Geolocation Map | Shared map view for discovering creative spaces within a radius. | Medium |
| FR-12 | Admin Dashboard | Admin manages users and moderates content across all shared sections. | High |
| FR-13 | Search & Discovery | Keyword search across artists, collectives, spaces, events, Marketplace, and Converse. | Medium |
| FR-14 | User Feed | Personalised activity feed of updates from followed users, collectives, spaces. | Low |
| FR-15 | Converse | Shared, public conversation feed — all roles post, comment, and reply here equally. | High |
| FR-16 | Canverses | Shared visual gallery feed browsable by all; artwork images shared by Artist users. | High |
| FR-17 | Marketplace — Listing | Artist users create listings (title, description, images, price) in the shared Marketplace. | High |
| FR-18 | Marketplace — Browsing | All authenticated users browse/search the same Marketplace by category, keyword, or price. | High |
| FR-19 | Marketplace — Contact | Any user contacts the listing artist via an in-platform enquiry. | Medium |
| FR-20 | Discover | Shared curated educational section; content managed by Admin, browsable by all. | Medium |

---

## 4. Non-Functional Requirements

| ID | Category | Requirement | Priority |
|---|---|---|---|
| NFR-01 | Security | Passwords hashed with bcrypt; JWTs use strong secrets and short expiry. | High |
| NFR-02 | Security | HTTPS enforced for all client-server communication. | High |
| NFR-03 | Security | Input validation/sanitisation on all API endpoints. | High |
| NFR-04 | Performance | Standard CRUD API responses within 2 seconds under normal load. | Medium |
| NFR-05 | Scalability | MongoDB schema supports growth without structural changes. | Medium |
| NFR-06 | Usability | Fully responsive across desktop and mobile. | High |
| NFR-07 | Reliability | 99% uptime target on Render for frontend and backend. | Medium |
| NFR-08 | Maintainability | Modular architecture — routes, controllers, models, middleware separated. | Medium |
| NFR-09 | Compatibility | Renders correctly on current Chrome, Firefox, Safari, Edge. | Medium |

---

## 5. Use Case Summary

| ID | Use Case | Actor | Description | FR Ref |
|---|---|---|---|---|
| UC-01 | Register Account | Guest | Submits registration with role selection. | FR-01 |
| UC-02 | Login | All Roles | Authenticates and lands on the shared dashboard. | FR-02, FR-03 |
| UC-03 | Manage Profile | All Roles | Updates personal profile info. | FR-04 |
| UC-04 | Upload Portfolio | Artist | Adds work samples to their profile, visible platform-wide. | FR-05 |
| UC-05 | Create Collective | Any User | Creates a collective and becomes its admin. | FR-06, FR-07 |
| UC-06 | Join Collective | Artist | Requests membership; collective admin approves/rejects. | FR-07 |
| UC-07 | List Creative Space | Creative Space | Creates a space listing visible in the shared directory and map. | FR-08, FR-11 |
| UC-08 | Post Event | Collective Admin, Space | Publishes an event tied to their specific collective/space, visible on the shared Events page. | FR-09, FR-10 |
| UC-09 | Discover via Map | All Roles | Browses the shared geolocation map. | FR-11 |
| UC-10 | Admin Moderation | Admin | Reviews flagged content, manages accounts. | FR-12 |
| UC-11 | Post to Converse | All Roles | Posts/replies in the shared conversation feed. | FR-15 |
| UC-12 | Browse Canverses | All Roles | Scrolls the shared visual gallery. | FR-16 |
| UC-13 | List Artwork for Sale | Artist | Creates a listing in the shared Marketplace. | FR-17 |
| UC-14 | Browse Marketplace | All Roles | Searches and browses the shared Marketplace; contacts artist. | FR-18, FR-19 |
| UC-15 | Explore Discover | All Roles | Browses the shared Discover section. | FR-20 |

---

## 6. System Constraints and Out of Scope

### 6.1 In Scope
- Multi-role registration, authentication, authorisation
- Shared dashboard, Marketplace, Converse, Canverses, and Discover experience for all roles
- Profile, portfolio, and collective management
- Event creation tied to a specific collective/space, published to the shared Events page
- Creative space listing with geolocation map
- Admin moderation panel

### 6.2 Out of Scope (Future Enhancements)
- Payment gateway integration and online transactions
- Event ticketing and seat management
- Creative space booking and reservation
- Native mobile application (iOS / Android)
- Advanced analytics and reporting dashboard
- Auction or bidding functionality for Marketplace

---

*AZY Platform | SRS | Koskei Nady Cherotich • Irene Komen*