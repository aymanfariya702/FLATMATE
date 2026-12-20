# FlatMate — Room, Flat & Flatmate Discovery Platform (Bengaluru)

**Find Your Space. Find Your People.**

FlatMate is a full-stack MERN web application designed for students, working professionals, and newcomers relocating to Bengaluru, India. It combines verified accommodation discovery (rooms, flats, and PGs) with preference-based flatmate matching, real-time messaging, a monthly rent splitting calculator, private safety reporting, and an audited admin moderation dashboard.

---

## Problem Statement & Objectives

People moving to Bengaluru often rely on fragmented social media groups, unverified listings, and word-of-mouth referrals to find shared housing. This creates three recurring problems:
1. **Scattered Discovery:** Accommodation listings and potential flatmates live on separate platforms with inconsistent filters.
2. **Lifestyle Mismatches:** Renters discover incompatibilities in budget, food habits, smoking preferences, cleanliness, or sleep schedules only after moving in.
3. **Trust & Safety Risks:** Misleading listings, fake deposits, and unresponsive moderation leave newcomers vulnerable to scams.

**Objectives:**
- Provide a unified platform for discovering Bengaluru rooms, flats, and PGs alongside compatible flatmates.
- Quantify lifestyle compatibility transparently using a deterministic, weighted preference-matching algorithm.
- Enable secure, consent-based communication via connection requests and real-time Socket.IO chat.
- Include practical utility tools (Rent Splitting Calculator) and a privacy-preserving reporting & admin moderation workflow.

---

## Proposed Solution

FlatMate separates responsibilities across three role-aware workflows:
- **Seekers:** Create a lifestyle profile, browse and filter Bengaluru accommodations, discover ranked flatmate matches, save wishlists, send connection requests, chat in real time, split monthly expenses with the Rent Calculator, and report suspicious users or listings.
- **Property Owners:** Publish and manage room/flat/PG listings with photo uploads, availability statuses (`available`, `occupied`, `inactive`), and incoming seeker inquiries.
- **Administrators:** Provisioned strictly via CLI (`BACKEND/scripts/createAdmin.mjs`), with access to an audited Admin Safety & Operations Dashboard to review private reports, suspend/reactivate accounts, and moderate or remove fraudulent listings.

---

## Main Features

- **Authentication & Role-Based Access Control:** Registration (`seeker` or `owner` only), login, logout, and HTTP-only JWT cookie sessions (`mateflat_token`) with `bcryptjs` password hashing and account status enforcement (`active`, `suspended`, `deactivated`).
- **Profile & Lifestyle Preferences:** Multi-step profile editor for age, occupation/study status, preferred Bengaluru localities, monthly budget range, food/smoking/cleanliness preferences, sleeping schedule, and target move-in date.
- **Accommodation Discovery & Owner Dashboard:** Filterable listings by locality, property type (`room`, `flat`, `pg`), furnishing, rent range, and amenities; owner CRUD with `multer` image uploads and availability management.
- **Preference-Based Flatmate Matching:** Deterministic compatibility scoring with transparent matching highlights and differences.
- **Wishlists:** Save and manage favorite properties (`SavedProperty`) and flatmate profiles (`SavedFlatmate`).
- **Connection Requests & Real-Time Chat:** Send, accept, reject, or cancel flatmate connection requests (`ContactRequest`), unlocking real-time 1-on-1 chat (`Conversation`, `Message`) via Socket.IO.
- **Rent Splitting Calculator:** Instant client-side monthly split estimator across rent, electricity, water, internet/WiFi, and other shared expenses for 1–20 flatmates.
- **Private Reporting System:** Report users (profiles or chat behavior) and property listings with category, description, and optional supporting evidence. Enforces validation, blocks self-reporting and duplicate active spam reports, and never auto-bans accounts.
- **Admin Safety & Operations Dashboard:** Protected `/admin` dashboard displaying platform metrics, report review (`pending`, `under_review`, `resolved`, `rejected`) with internal notes, user inspection/suspension/reactivation, property moderation/removal, and an immutable `AdminActionLog`.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router DOM 7, Tailwind CSS 4 (`@tailwindcss/vite`), Axios, Socket.IO Client, Lucide React |
| **Backend** | Node.js (ESM), Express 4, Socket.IO 4, Mongoose 8, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `cors`, `helmet`, `morgan`, `multer`, `dotenv` |
| **Database** | MongoDB |
| **Testing** | Node.js built-in test runner (`node:test`, `node:assert/strict`) |

---

## System Architecture

```text
+-----------------------+       HTTPS / REST (Axios + Cookies)       +------------------------+
|   React + Vite SPA    | <----------------------------------------> |   Express.js API       |
|  (localhost:5173)     |                                            |   (localhost:5000)     |
|                       |       WebSockets (Socket.IO + JWT)         |                        |
|  AuthContext, Pages,  | <----------------------------------------> |  Controllers, Routes,  |
|  Components, Services |                                            |  Middleware, Socket.IO |
+-----------------------+                                            +-----------+------------+
                                                                                 |
                                                                       Mongoose ODM
                                                                                 |
                                                                     +-----------v------------+
                                                                     |        MongoDB         |
                                                                     |  (mateflat database)   |
                                                                     +------------------------+
```

---

## Project Structure

### Backend (`BACKEND/`)
```text
BACKEND/
├── config/
│   ├── db.js                  # MongoDB connection setup
│   └── socket.js              # Socket.IO JWT authentication & chat room handlers
├── controllers/               # Route handlers (auth, profile, property, ownerProperty,
│                              # flatmate, contactRequest, chat, report, admin, health)
├── middleware/
│   ├── authMiddleware.js      # protect, optionalProtect, authorizeRoles
│   ├── errorMiddleware.js     # notFoundHandler, errorHandler
│   ├── rateLimitMiddleware.js # In-memory request rate limiter
│   └── uploadMiddleware.js    # Multer image upload handling
├── models/                    # Mongoose schemas & indexes
├── routes/                    # Express routers mounted under /api/*
├── scripts/
│   ├── createAdmin.mjs        # CLI-only admin account provisioning
│   ├── seedDemoProperties.mjs # Demo property & owner seeder
│   ├── verifyAuth.mjs         # Live Auth API verification script
│   └── verifyFlatmatesAndChat.mjs # Live Flatmates & Chat verification script
├── tests/
│   ├── flatmateMatcher.test.mjs   # Matching algorithm unit tests
│   └── securityAndAdmin.test.mjs  # Auth, reporting & admin controller unit tests
├── uploads/                   # Uploaded property images (served at /uploads)
├── utils/
│   ├── constants.js           # Enums, Bengaluru areas, amenities, report/request statuses
│   ├── flatmateMatcher.js     # Weighted compatibility scoring engine
│   └── jwt.js                 # JWT signing & HTTP-only cookie options
└── server.js                  # Express + HTTP + Socket.IO entry point
```

### Frontend (`FRONTEND/`)
```text
FRONTEND/
├── src/
│   ├── components/            # Reusable UI (Navbar, Footer, Button, Input, PropertyCard,
│   │                          # FlatmateCard, FilterSidebar, ReportModal, ConfirmDialog, etc.)
│   ├── constants/             # Bengaluru localities, labels, and filter options
│   ├── context/               # AuthContext (session check, login, register, logout)
│   ├── data/                  # Demo preview data for landing page showcase
│   ├── layouts/               # MainLayout (Navbar + Outlet + Footer)
│   ├── pages/                 # HomePage, AccommodationPage, PropertyDetailPage,
│   │                          # FlatmatesPage, FlatmateDetailPage, ProfilePage,
│   │                          # DashboardPage, OwnerDashboardPage, MessagesPage,
│   │                          # RentCalculatorPage, AdminDashboardPage, LoginPage, RegisterPage, InfoPages
│   ├── services/              # Axios client (api.js) & Socket.IO client (socket.js)
│   ├── utils/                 # Media URL resolution helpers
│   ├── App.jsx                # Route definitions & ProtectedRoute guards
│   └── main.jsx               # React root + BrowserRouter + AuthProvider
└── vite.config.js             # Vite + React + Tailwind v4 configuration
```

---

## Database Collections (MongoDB)

| Collection / Model | Purpose |
| --- | --- |
| `users` (`User`) | User accounts (`seeker`, `owner`, `admin`), hashed passwords, `accountStatus` (`active`, `suspended`, `deactivated`) |
| `flatmateprofiles` (`FlatmateProfile`) | Seeker lifestyle preferences, Bengaluru areas, budget range, move-in date, visibility flag |
| `properties` (`Property`) | Accommodation listings (`room`, `flat`, `pg`), rent, deposit, amenities, images, availability, soft-delete flag |
| `savedproperties` (`SavedProperty`) | User property wishlist entries |
| `savedflatmates` (`SavedFlatmate`) | User saved flatmate profile entries |
| `contactrequests` (`ContactRequest`) | Flatmate/property connection requests (`pending`, `accepted`, `rejected`, `cancelled`) |
| `conversations` (`Conversation`) | 1-on-1 chat threads between connected users |
| `messages` (`Message`) | Individual chat messages with sender, text, and read state |
| `reports` (`Report`) | Private safety reports targeting a `user` or `property`, with `pending`, `under_review`, `resolved`, `rejected` statuses and partial unique indexes to prevent active spam duplicates |
| `adminactionlogs` (`AdminActionLog`) | Audit trail of admin actions (`USER_SUSPENDED`, `USER_REACTIVATED`, `PROPERTY_STATUS_CHANGED`, `PROPERTY_REMOVED`, `REPORT_UPDATED`) |

---

## Matching Algorithm Explanation

Implemented in `BACKEND/utils/flatmateMatcher.js`, compatibility between two `FlatmateProfile` documents is scored out of **100%** using weighted criteria (`MATCH_WEIGHTS`):

| Criterion | Weight | Scoring Behavior |
| --- | --- | --- |
| **Monthly Budget** | `25%` | Measures overlap between `[minBudget, maxBudget]` ranges; non-overlapping budgets decay smoothly based on gap |
| **Preferred Locations** | `25%` | Measures shared Bengaluru localities relative to preferred areas |
| **Sleeping Schedule** | `15%` | Exact match = 100%; `flexible` pairs compatibly with `early_bird` or `night_owl` |
| **Food Preference** | `10%` | Exact match or `no_preference` scores high; `veg`/`vegan` vs `non_veg` flagged as a difference |
| **Cleanliness Preference** | `10%` | Exact match = 100%; adjacent levels score partially |
| **Smoking Preference** | `10%` | Exact match or `no_preference` scores high; `non_smoker` vs `smoker` flagged as a difference |
| **Preferred Move-In Date** | `5%` | Closer move-in dates score higher; large gaps reduce score |

Missing or unspecified preferences are **never** treated as confirmed matches.

---

## Installation & Environment Setup

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB (local instance at `mongodb://127.0.0.1:27017/mateflat` or MongoDB Atlas URI)

### 1. Backend Setup
```bash
cd BACKEND
npm install
```

Create `BACKEND/.env` based on `BACKEND/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/mateflat
JWT_SECRET=replace_with_a_long_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 2. Frontend Setup
```bash
cd FRONTEND
npm install
```

Create `FRONTEND/.env` based on `FRONTEND/.env.example`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### 3. Optional: Seed Demo Properties & Create an Admin Account
With MongoDB running:
```bash
# Seed sample Bengaluru properties (from BACKEND/)
npm run seed:demo

# Create or promote an admin account (PowerShell example)
$env:ADMIN_EMAIL="admin@mateflat.in"; $env:ADMIN_PASSWORD="StrongAdminPassword123"; node scripts/createAdmin.mjs
```

---

## Running the Application

Start both servers in separate terminals:

```bash
# Terminal 1 — Backend API & Socket.IO (http://localhost:5000)
cd BACKEND
npm run dev

# Terminal 2 — Frontend Vite Dev Server (http://localhost:5173)
cd FRONTEND
npm run dev
```

*(On Windows PowerShell if `npm.ps1` script execution is restricted, use `npm.cmd` instead of `npm`, e.g., `npm.cmd run dev`.)*

Production frontend build:
```bash
cd FRONTEND
npm run build
```

---

## API Overview

| Prefix | Auth | Purpose |
| --- | --- | --- |
| `/api/health` | Public | Server & database health check |
| `/api/auth` | Public / Protected | `POST /register`, `POST /login`, `POST /logout`, `GET /me` |
| `/api/profile` | Protected | `GET /me`, `PUT /me` for user & flatmate preferences |
| `/api/properties` | Public / Protected | Browse, filter, view details, and save/unsave properties |
| `/api/owner/properties` | Owner | Owner property CRUD, image upload, and inquiry management |
| `/api/flatmates` | Protected / Public | Ranked flatmate discovery, profile details, and saved flatmates |
| `/api/contact-requests` | Protected | Send, list, accept, reject, and cancel connection requests |
| `/api/chat` | Protected | List conversations, fetch message history, send messages |
| `/api/reports` | Protected | `POST /` to submit private user/property safety reports |
| `/api/admin` | Admin only | Overview metrics, user inspection/suspension, property moderation, report review, and audit logs |

---

## Testing Information

### Automated Unit Tests (No Database Required)
```bash
cd BACKEND
npm test
```
Runs 14 tests across:
- `tests/flatmateMatcher.test.mjs` (5 tests): Weight sum validation, 100% identical match, missing preference handling, incompatible profiles, and partial budget/routine overlap.
- `tests/securityAndAdmin.test.mjs` (9 tests, with mocked Mongoose models): Role authorization (`403`), JWT `protect` middleware (`401`/`403` for suspended users), admin self-registration prevention, report validation, duplicate active report blocking (`409`), admin self/peer suspension guards, report status validation, and `AdminActionLog` recording.

### Live API Verification Scripts (Requires Running Backend + MongoDB)
```bash
cd BACKEND
node scripts/verifyAuth.mjs
node scripts/verifyFlatmatesAndChat.mjs
```

---

## Current Limitations & Future Enhancements

**Current Limitations:**
- Rate limiting (`rateLimitMiddleware.js`) uses an in-memory store, suitable for a single-instance deployment.
- Uploaded property images are stored locally in `BACKEND/uploads/` rather than cloud object storage.
- Live end-to-end backend + database flows require a running MongoDB instance (`MONGO_URI`).

**Future Enhancements:**
- Cloud media storage (e.g., Cloudinary or S3) for property and profile photos.
- Email verification and password reset flows.
- Automated map/distance scoring using geospatial coordinates for Bengaluru localities.
- Real-time notification badges for new connection requests and admin report updates.
