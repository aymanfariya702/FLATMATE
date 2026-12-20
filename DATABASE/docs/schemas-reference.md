# MateFlat — Mongoose Schema Reference

All Mongoose models are implemented in `BACKEND/models/` and exported together via `BACKEND/models/index.js`.

---

## 1. `User` (`BACKEND/models/User.js`)
| Field | Type | Constraints / Validation |
|---|---|---|
| `fullName` | String | Required, trimmed, 2–100 chars |
| `email` | String | Required, unique, lowercase, trimmed, email format |
| `password` | String | Required, min 8 chars, `select: false`, hashed with `bcryptjs` |
| `phoneNumber` | String | Optional, Indian mobile format (`+91` optional, 10 digits starting `6-9`) |
| `profilePhoto` | String | Optional URL/path, default `""` |
| `isAgeConfirmed` | Boolean | Required, must be `true` (18+ confirmation) |
| `role` | String | Enum: `seeker`, `owner`, `admin` (default: `seeker`) |
| `accountStatus` | String | Enum: `active`, `suspended`, `deactivated` (default: `active`) |
| `createdAt` / `updatedAt` | Date | Managed via `{ timestamps: true }` |

---

## 2. `FlatmateProfile` (`BACKEND/models/FlatmateProfile.js`)
| Field | Type | Constraints / Validation |
|---|---|---|
| `user` | ObjectId (`User`) | Required, unique |
| `preferredLocations` | `[String]` | Required, deduplicated non-empty Bengaluru localities |
| `minBudget` | Number | Required, min `1000` (INR) |
| `maxBudget` | Number | Required, min `1000`, must be `>= minBudget` |
| `foodPreference` | String | Enum: `veg`, `non_veg`, `eggetarian`, `vegan`, `no_preference` |
| `smokingPreference` | String | Enum: `non_smoker`, `occasional`, `smoker`, `no_preference` |
| `sleepingSchedule` | String | Enum: `early_bird`, `night_owl`, `flexible` |
| `workOrStudyStatus` | String | Enum: `working`, `studying`, `both`, `other` |
| `occupation` | String | Required, trimmed, max 120 chars |
| `cleanlinessPreference` | String | Enum: `very_tidy`, `moderate`, `relaxed` |
| `preferredMoveInDate` | Date | Required |
| `aboutMe` | String | Optional, trimmed, max 1000 chars |
| `isActive` | Boolean | Default `true` |
| `createdAt` / `updatedAt` | Date | Managed via `{ timestamps: true }` |

---

## 3. `Property` (`BACKEND/models/Property.js`)
| Field | Type | Constraints / Validation |
|---|---|---|
| `owner` | ObjectId (`User`) | Required |
| `title` | String | Required, trimmed, 5–150 chars |
| `description` | String | Required, trimmed, 20–3000 chars |
| `propertyType` | String | Enum: `room`, `flat`, `pg` |
| `location` | String | Required, trimmed Bengaluru locality, max 100 chars |
| `address` | String | Required, trimmed, max 300 chars |
| `monthlyRent` | Number | Required, min `500` (INR) |
| `deposit` | Number | Required, min `0` |
| `bedrooms` | Number | Required, `0–20` |
| `amenities` | `[String]` | Optional deduplicated list |
| `images` | `[String]` | Optional list, max 15 image URLs |
| `availabilityStatus` | String | Enum: `available`, `occupied`, `inactive` (default: `available`) |
| `createdAt` / `updatedAt` | Date | Managed via `{ timestamps: true }` |

---

## 4. `SavedProperty` (`BACKEND/models/SavedProperty.js`)
| Field | Type | Constraints / Validation |
|---|---|---|
| `user` | ObjectId (`User`) | Required |
| `property` | ObjectId (`Property`) | Required |
| **Unique Index** | `{ user: 1, property: 1 }` | Prevents duplicate saved properties per user |

---

## 5. `SavedFlatmate` (`BACKEND/models/SavedFlatmate.js`)
| Field | Type | Constraints / Validation |
|---|---|---|
| `user` | ObjectId (`User`) | Required |
| `flatmate` | ObjectId (`FlatmateProfile`) | Required |
| **Unique Index** | `{ user: 1, flatmate: 1 }` | Prevents duplicate saved flatmates per user |

---

## 6. `Conversation` (`BACKEND/models/Conversation.js`)
| Field | Type | Constraints / Validation |
|---|---|---|
| `participants` | `[ObjectId]` (`User`) | Exactly 2 distinct user IDs |
| `participantKey` | String | Auto-generated sorted `<id1>_<id2>`, unique |
| `lastMessage` | ObjectId (`Message`) | Optional reference to most recent message |
| `createdAt` / `updatedAt` | Date | Managed via `{ timestamps: true }` |

---

## 7. `Message` (`BACKEND/models/Message.js`)
| Field | Type | Constraints / Validation |
|---|---|---|
| `conversation` | ObjectId (`Conversation`) | Required |
| `sender` | ObjectId (`User`) | Required |
| `receiver` | ObjectId (`User`) | Required, must differ from `sender` |
| `content` | String | Required, trimmed, 1–2000 chars |
| `readStatus` | Boolean | Default `false` |
| `readAt` | Date | Default `null` |
| `createdAt` / `updatedAt` | Date | `createdAt` serves as message timestamp |

---

## 8. `Report` (`BACKEND/models/Report.js`)
| Field | Type | Constraints / Validation |
|---|---|---|
| `reporter` | ObjectId (`User`) | Required |
| `targetType` | String | Enum: `user`, `property` |
| `reportedUser` | ObjectId (`User`) | Required iff `targetType === "user"` (cannot equal `reporter`) |
| `reportedProperty` | ObjectId (`Property`) | Required iff `targetType === "property"` |
| `reason` | String | Enum: `spam`, `fake_listing`, `scam_or_fraud`, `harassment`, `inappropriate_content`, `incorrect_details`, `other` |
| `description` | String | Required, trimmed, 10–1500 chars |
| `status` | String | Enum: `pending`, `under_review`, `resolved`, `dismissed` (default: `pending`) |
| `adminResponse` | String | Optional, trimmed, max 1000 chars |
| `reviewedBy` | ObjectId (`User`) | Optional admin user reference |
| `createdAt` / `updatedAt` | Date | Managed via `{ timestamps: true }` |

---

## 9. `ContactRequest` (`BACKEND/models/ContactRequest.js`)
| Field | Type | Constraints / Validation |
|---|---|---|
| `sender` | ObjectId (`User`) | Required |
| `receiver` | ObjectId (`User`) | Required, must differ from `sender` |
| `property` | ObjectId (`Property`) | Optional context reference |
| `message` | String | Optional intro note, max 500 chars |
| `status` | String | Enum: `pending`, `accepted`, `rejected`, `cancelled` (default: `pending`) |
| **Partial Unique Index** | `{ sender: 1, receiver: 1 }` | Enforced when `status === "pending"` |
