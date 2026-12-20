# MateFlat — MongoDB Collection Planning & Architecture

> **Note:** MongoDB is managed via Mongoose inside `BACKEND/models/` and connected through `BACKEND/config/db.js`. This `DATABASE` folder stores schema planning and reference documentation only — no separate database server or duplicate backend configuration lives here.

---

## 1. Collection Overview

| # | Collection Name | Mongoose Model | Purpose |
|---|---|---|---|
| 1 | `users` | `User` | Registered accounts (seekers, property owners, admins), bcrypt-hashed passwords, and account status |
| 2 | `flatmateprofiles` | `FlatmateProfile` | Flatmate preference profiles (Bengaluru locations, budget, food, smoking, sleep, cleanliness, move-in date) for automated matching |
| 3 | `properties` | `Property` | Rooms, flats, and PG listings uploaded by owners in Bengaluru |
| 4 | `savedproperties` | `SavedProperty` | Join collection linking a user to bookmarked property listings |
| 5 | `savedflatmates` | `SavedFlatmate` | Join collection linking a user to bookmarked flatmate profiles |
| 6 | `conversations` | `Conversation` | 1-on-1 chat threads between two distinct users |
| 7 | `messages` | `Message` | Individual messages inside a conversation, with read tracking |
| 8 | `reports` | `Report` | Moderation reports targeting suspicious users or property listings |
| 9 | `contactrequests` | `ContactRequest` | Initial connection/contact requests between interested users before or alongside chat |

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| FLATMATE_PROFILES : "has optional"
    USERS ||--o{ PROPERTIES : "owns"
    USERS ||--o{ SAVED_PROPERTIES : "saves"
    PROPERTIES ||--o{ SAVED_PROPERTIES : "saved by"
    USERS ||--o{ SAVED_FLATMATE : "saves"
    FLATMATE_PROFILES ||--o{ SAVED_FLATMATE : "saved by"
    USERS ||--o{ CONVERSATIONS : "participates in"
    CONVERSATIONS ||--o{ MESSAGES : "contains"
    USERS ||--o{ MESSAGES : "sends / receives"
    USERS ||--o{ REPORTS : "submits / target"
    PROPERTIES ||--o{ REPORTS : "reported in"
    USERS ||--o{ CONTACT_REQUESTS : "sends / receives"
    PROPERTIES ||--o{ CONTACT_REQUESTS : "optional context"
```

---

## 3. Data Integrity, Security & Indexing Strategy

### Password & Sensitive Data Protection
- `User.password` uses `select: false` so queries never return password hashes unless explicitly requested during login.
- A Mongoose `pre('save')` hook hashes passwords with `bcryptjs` (salt factor `12`). Plain-text passwords are never stored.
- A `toJSON` transform strips `password` from serialized User documents as an extra safeguard.

### Duplicate Prevention
- `User.email`: unique index (lowercased & trimmed).
- `FlatmateProfile.user`: unique index (one flatmate profile per user).
- `SavedProperty`: compound unique index on `{ user: 1, property: 1 }`.
- `SavedFlatmate`: compound unique index on `{ user: 1, flatmate: 1 }`.
- `Conversation.participantKey`: unique sorted `<userA>_<userB>` key prevents duplicate 1-on-1 threads.
- `ContactRequest`: partial unique index on `{ sender: 1, receiver: 1 }` where `status: 'pending'` prevents duplicate active requests while allowing re-requests if previously cancelled or rejected.

### Query & Search Indexes
- `Property`: compound filter index `{ location: 1, propertyType: 1, availabilityStatus: 1, monthlyRent: 1 }` plus a text index on `title`, `description`, `location`, and `address`.
- `FlatmateProfile`: indexes on `preferredLocations`, `{ minBudget: 1, maxBudget: 1 }`, `preferredMoveInDate`, and compatibility preference fields.
- `Message`: compound index `{ conversation: 1, createdAt: 1 }` for chronological chat pagination and `{ receiver: 1, readStatus: 1 }` for unread badge counts.
- `Report`: `{ status: 1, createdAt: -1 }` for the admin moderation queue.
