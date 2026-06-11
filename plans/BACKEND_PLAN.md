# Bodhi-Mitra — Backend Plan
> Stack: Node.js + Express + TypeScript + MongoDB (Mongoose) + Socket.io + WebRTC Signaling + Cloudinary
> Author reference: Samar Gautam (freelance)
> Style: TypeScript + ts-node-dev for dev, compiled to JS for production

---

## 1. Folder Structure

```
Backend/
├── src/
│   ├── config/
│   │   ├── db.ts                  # Mongoose connect
│   │   ├── cloudinary.ts          # Cloudinary SDK init
│   │   └── env.ts                 # Validate required env vars on startup
│   │
│   ├── models/
│   │   ├── User.model.ts
│   │   ├── Consultation.model.ts
│   │   ├── ConsultationRequest.model.ts
│   │   ├── Message.model.ts
│   │   ├── Notification.model.ts
│   │   └── Review.model.ts
│   │
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── user.controller.ts
│   │   ├── consultation.controller.ts
│   │   ├── consultationRequest.controller.ts
│   │   ├── review.controller.ts
│   │   └── admin.controller.ts
│   │
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── user.routes.ts
│   │   ├── consultation.routes.ts
│   │   ├── consultationRequest.routes.ts
│   │   ├── review.routes.ts
│   │   └── admin.routes.ts
│   │
│   ├── middlewares/
│   │   ├── auth.middleware.ts      # Verify JWT, attach req.user
│   │   ├── role.middleware.ts      # allowRoles(...roles) guard
│   │   ├── upload.middleware.ts    # multer memoryStorage + cloudinary upload
│   │   └── error.middleware.ts     # Global error handler
│   │
│   ├── socket/
│   │   ├── index.ts               # Init socket.io, attach all handlers
│   │   ├── presence.socket.ts     # online/offline tracking
│   │   ├── emergency.socket.ts    # emergency request/accept/cancel
│   │   ├── request.socket.ts      # browse-and-request flow (online + offline notify)
│   │   ├── chat.socket.ts         # room messaging
│   │   └── webrtc.socket.ts       # WebRTC signaling relay
│   │
│   ├── utils/
│   │   ├── jwt.utils.ts           # signAccessToken, signRefreshToken, verifyToken
│   │   ├── apiResponse.utils.ts   # ApiResponse class (statusCode, data, message)
│   │   ├── apiError.utils.ts      # ApiError class extends Error
│   │   └── asyncHandler.utils.ts  # asyncHandler(fn) wrapper
│   │
│   ├── types/
│   │   └── express.d.ts           # Extend Express Request to include req.user (IUser)
│   │
│   ├── app.ts                     # Express app setup
│   └── index.ts                   # HTTP server + socket attach + DB connect
│
├── .env
├── .env.example
├── tsconfig.json
└── package.json
```

---

## 2. package.json — Dependencies

**Production:**
- `express` — HTTP server
- `mongoose` — MongoDB ODM
- `socket.io` — real-time
- `jsonwebtoken` — JWT signing/verification
- `bcryptjs` — password hashing
- `cloudinary` — CDN uploads
- `multer` — file handling before Cloudinary upload
- `cors` — cross-origin for frontend
- `cookie-parser` — read httpOnly refresh token cookie
- `dotenv` — env loading

**Dev:**
- `typescript` — TypeScript compiler
- `ts-node-dev` — run TS directly in dev with auto-restart (replaces nodemon)
- `@types/express` — Express types
- `@types/mongoose` — Mongoose types (usually included with mongoose itself)
- `@types/jsonwebtoken` — JWT types
- `@types/bcryptjs` — bcryptjs types
- `@types/multer` — multer types
- `@types/cors` — cors types
- `@types/cookie-parser` — cookie-parser types
- `@types/node` — Node.js built-in types

**Install command:**
```bash
npm install express mongoose socket.io jsonwebtoken bcryptjs cloudinary multer cors cookie-parser dotenv
npm install -D typescript ts-node-dev @types/express @types/jsonwebtoken @types/bcryptjs @types/multer @types/cors @types/cookie-parser @types/node
```

**tsconfig.json (important settings):**
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

**package.json scripts:**
```json
{
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  }
}
```

> Note: With TypeScript + commonjs, do NOT use `"type": "module"` in package.json. Use `require`/`module.exports` style is handled automatically by the compiler — you still write `import/export` in TypeScript.

**Learn:**
- TypeScript with Node.js: https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html
- ts-node-dev: https://github.com/wclr/ts-node-dev
- Mongoose with TypeScript: https://mongoosejs.com/docs/typescript.html

---

## 3. Environment Variables (`.env.example`)

```env
PORT=8000
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/bodhimitra
NODE_ENV=development

JWT_ACCESS_SECRET=your_access_secret_here
JWT_REFRESH_SECRET=your_refresh_secret_here
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

CLIENT_URL=http://localhost:5173
```

> `env.ts` should check all of these exist on startup and throw if any are missing.

---

## 4. MongoDB Models

### 4.1 User.model.ts

> In TypeScript + Mongoose, you define an interface for the document shape, then pass it as a generic to the schema. This gives you full type safety on model methods and queries.

**Pattern to follow:**
```ts
import { Schema, model, Document } from 'mongoose'

export interface IUser extends Document {
  name: string
  email: string
  // ... all fields
  isPasswordCorrect(password: string): Promise<boolean>
}

const userSchema = new Schema<IUser>({ ... })
export const User = model<IUser>('User', userSchema)
```

**Fields:**
| Field | Type | Notes |
|---|---|---|
| name | String | required |
| email | String | required, unique, lowercase |
| password | String | required, bcrypt hashed |
| role | String | enum: `patient`, `psychologist`, `admin` |
| avatar | String | Cloudinary URL |
| isOnline | Boolean | default false, updated via socket |
| isVerified | Boolean | default false — only matters for psychologists |
| specializations | [String] | psychologist only |
| bio | String | psychologist only |
| averageRating | Number | default 0 — psychologist only, recalculated on each new review |
| totalReviews | Number | default 0 — psychologist only, incremented on each new review |
| refreshToken | String | stored for rotation |
| createdAt | Date | auto via timestamps |

**Methods to add:**
- `isPasswordCorrect(password)` — bcrypt compare
- Remove `password` and `refreshToken` from JSON output (use `transform` in toJSON)

**Pre-save hook:** hash password before saving if modified

---

### 4.2 Consultation.model.ts

**Fields:**
| Field | Type | Notes |
|---|---|---|
| patientId | ObjectId | ref: User |
| psychologistId | ObjectId | ref: User |
| status | String | enum: `pending`, `active`, `completed`, `cancelled` |
| type | String | enum: `chat`, `audio`, `video` |
| startTime | Date | set when status → active |
| endTime | Date | set when status → completed/cancelled |
| duration | Number | minutes, calculated on end |
| notes | String | psychologist's private session notes |

**Index:** patientId + status, psychologistId + status (for dashboard queries)

---

### 4.3 Message.model.ts

**Fields:**
| Field | Type | Notes |
|---|---|---|
| consultationId | ObjectId | ref: Consultation |
| senderId | ObjectId | ref: User |
| content | String | text content (empty if file) |
| type | String | enum: `text`, `image`, `file` |
| fileUrl | String | Cloudinary URL (for image/file) |
| fileName | String | original file name |
| isRead | Boolean | default false |
| createdAt | Date | auto |

**Index:** consultationId + createdAt (for paginated chat history)

---

### 4.4 Notification.model.ts

**Fields:**
| Field | Type | Notes |
|---|---|---|
| recipientId | ObjectId | ref: User |
| type | String | enum: `emergency_request`, `consultation_accepted`, `consultation_ended`, `consultation_request`, `consultation_request_accepted`, `consultation_request_declined`, `system` |
| title | String | short title |
| body | String | full message |
| data | Mixed | extra payload (e.g. consultationId, requestId) |
| isRead | Boolean | default false |
| createdAt | Date | auto |

---

### 4.5 ConsultationRequest.model.ts

> This model handles the "browse and request" flow — patient picks a specific psychologist.

**Fields:**
| Field | Type | Notes |
|---|---|---|
| patientId | ObjectId | ref: User, required |
| psychologistId | ObjectId | ref: User, required |
| message | String | optional note from patient explaining why they want this psychologist |
| status | String | enum: `pending`, `accepted`, `declined`, `expired` — default: `pending` |
| type | String | enum: `chat`, `audio`, `video` — chosen by patient at request time |
| createdAt | Date | auto |
| expiresAt | Date | set to createdAt + 48 hours — use MongoDB TTL index to auto-delete expired docs |

**Indexes:**
- `patientId` + `status` — enforce one active request per patient (check in controller before creating)
- TTL index on `expiresAt` — MongoDB auto-deletes expired requests

**One active request rule (enforce in controller):**
Before creating a new ConsultationRequest, query:
```js
ConsultationRequest.findOne({ patientId, status: 'pending' })
```
If one exists → reject with 400: "You already have a pending request. Cancel it before sending a new one."

---

### 4.6 Review.model.ts

**Fields:**
| Field | Type | Notes |
|---|---|---|
| consultationId | ObjectId | ref: Consultation, unique — enforces one review per session |
| patientId | ObjectId | ref: User |
| psychologistId | ObjectId | ref: User |
| rating | Number | required, min: 1, max: 5 |
| comment | String | optional, max 500 chars |
| createdAt | Date | auto |

**Index:** `consultationId` unique — prevents duplicate reviews
**Index:** `psychologistId` — for fast lookup of all reviews for a psychologist

**Post-save hook:** after a review is saved, recalculate and update `averageRating` and `totalReviews` on the psychologist's User document using aggregation:
```js
// Recalculate using:
Review.aggregate([
  { $match: { psychologistId } },
  { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }
])
// Then update User: { averageRating: avg, totalReviews: count }
```

---

## 5. REST API Reference

### Base URL: `/api`

---

### 5.1 Auth — `/api/auth`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/register` | Public | Register new user |
| POST | `/login` | Public | Login, returns access token + sets refresh cookie |
| POST | `/logout` | Private | Clear refresh token |
| POST | `/refresh-token` | Public (cookie) | Issue new access token using refresh token |

**Register body:**
```json
{
  "name": "string",
  "email": "string",
  "password": "string",
  "role": "patient | psychologist"
}
```

**Login response:**
```json
{
  "accessToken": "...",
  "user": { "id", "name", "email", "role", "avatar", "isVerified" }
}
```
> Refresh token goes as `httpOnly`, `secure`, `sameSite: strict` cookie. Never in response body.

---

### 5.2 Users — `/api/users`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/me` | Private (any role) | Get own profile |
| PATCH | `/me` | Private | Update name, bio, specializations |
| PATCH | `/me/avatar` | Private | Upload avatar to Cloudinary |
| GET | `/psychologists` | Public | List all verified psychologists — includes `averageRating`, `totalReviews`, `isOnline`, `specializations`. Supports query params: `?online=true`, `?specialization=anxiety` |
| GET | `/psychologists/:id` | Public | Single psychologist public profile with full details and rating |

---

### 5.3 Consultations — `/api/consultations`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/history` | Private | Patient or psychologist sees their sessions |
| GET | `/:id` | Private | Single consultation detail |
| GET | `/:id/messages` | Private | Paginated message history for a consultation |
| PATCH | `/:id/notes` | Psychologist | Add/update session notes |

---

### 5.4 Consultation Requests — `/api/consultation-requests`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/` | Patient | Send a request to a specific psychologist. Enforces one-active-at-a-time rule. |
| GET | `/my` | Patient | Get own active/past requests |
| DELETE | `/:id` | Patient | Cancel a pending request |
| GET | `/incoming` | Psychologist | See all pending requests directed at them |
| PATCH | `/:id/accept` | Psychologist | Accept request → creates Consultation doc, notifies patient via socket if online |
| PATCH | `/:id/decline` | Psychologist | Decline request → notifies patient via socket if online |

**POST `/` request body:**
```json
{
  "psychologistId": "string",
  "type": "chat | audio | video",
  "message": "optional string"
}
```

**Accept response:** returns the newly created `Consultation` object so frontend can navigate to `/chat/:consultationId`

---

### 5.5 Reviews — `/api/reviews`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/` | Patient | Submit a review after consultation ends |
| GET | `/psychologist/:id` | Public | Get all reviews for a psychologist (paginated) |
| GET | `/consultation/:id` | Private | Check if patient already reviewed this consultation |

**POST `/` body:**
```json
{
  "consultationId": "string",
  "rating": 1-5,
  "comment": "optional string"
}
```

**Validation rules:**
- Patient must have been participant in this consultation
- Consultation must have status `completed`
- Only one review per consultation (enforced by unique index + controller check)

---

### 5.6 Admin — `/api/admin`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/users` | Admin | All users, filterable by role |
| PATCH | `/users/:id/verify` | Admin | Verify a psychologist |
| PATCH | `/users/:id/suspend` | Admin | Suspend any user |
| DELETE | `/users/:id` | Admin | Delete user |
| GET | `/consultations` | Admin | All consultations with filters |
| GET | `/stats` | Admin | Counts: users, sessions, active now |

---

## 6. Socket Architecture

### 6.1 Socket Init (`socket/index.ts`)

- Attach socket.io to HTTP server
- Use `cors` with `CLIENT_URL`
- On connection: verify JWT from `auth.token` handshake query
- Attach `socket.userId` and `socket.userRole` from decoded token
- Import and register all socket handler modules
- Maintain an in-memory Map: `onlinePsychologists = Map<userId, socketId>`

```js
// Handshake auth pattern (frontend must send):
// socket = io(SERVER_URL, { auth: { token: accessToken } })
```

---

### 6.2 Presence (`presence.socket.ts`)

**Events handled:**

| Event | Direction | Description |
|---|---|---|
| `connection` | Server receives | If role is psychologist → add to onlinePsychologists map, update DB isOnline: true, broadcast `psychologist:status` to all |
| `disconnect` | Server receives | Remove from map, update DB isOnline: false, broadcast `psychologist:status` to all |
| `patient:connected` | Server receives | Mark patient online in DB |

---

### 6.3 Emergency (`emergency.socket.ts`)

**This is the core flow. Must be bulletproof.**

| Event | Direction | Description |
|---|---|---|
| `emergency:request` | Patient → Server | Patient emits this. Server validates: is authenticated, is patient role, no active consultation already. Creates Notification docs for all online psychologists. Broadcasts `emergency:incoming` to all online psychologist sockets. |
| `emergency:incoming` | Server → All online psychologists | Payload: `{ requestId, patientSocketId, timestamp }` — no patient PII |
| `emergency:accepted` | Psychologist → Server | Server checks: is this psychologist still online, is request still open (not already accepted). Creates Consultation doc with status `pending`. Emits `emergency:matched` to patient. Emits `emergency:taken` to all OTHER psychologists (to dismiss their notification). |
| `emergency:matched` | Server → Patient | Payload: `{ consultationId, psychologistId, psychologistName }` |
| `emergency:taken` | Server → Other psychologists | Dismiss the notification on their UI |
| `emergency:cancelled` | Patient → Server | Patient cancelled before anyone accepted. Removes pending request. Notifies online psychologists to dismiss. |
| `emergency:timeout` | Server → Patient | If no psychologist accepts within 60 seconds |

**Race condition protection:**
- Server must use a lock/flag per `requestId` so two psychologists cannot accept simultaneously
- Use an in-memory Set: `activeEmergencyRequests = Set<requestId>`
- On accept: check if requestId is in set → if yes proceed + delete from set; if no → emit `emergency:already_taken` to that psychologist

---

### 6.4 Consultation Request Socket (`request.socket.ts`)

> Handles the browse-and-request flow. Separate from emergency — calmer, intentional.

| Event | Direction | Description |
|---|---|---|
| `consultation:request` | Patient → Server | Patient sends a request to a specific psychologist. Payload: `{ psychologistId, type, message }`. Server first checks one-active-request rule. Saves `ConsultationRequest` to DB. If psychologist is currently in `onlinePsychologists` map → emit `consultation:request:incoming` to their socket immediately. If offline → saved in DB, psychologist will see it on next login via REST `GET /consultation-requests/incoming`. |
| `consultation:request:incoming` | Server → Psychologist | Payload: `{ requestId, patientName, type, message, timestamp }` — shown as notification in psychologist dashboard |
| `consultation:request:accepted` | Psychologist → Server | Payload: `{ requestId }`. Server: updates request status → `accepted`, creates Consultation doc, emits `consultation:request:accepted` to patient if online. |
| `consultation:request:accepted` | Server → Patient | Payload: `{ requestId, consultationId, psychologistName }` — patient can now navigate to `/chat` |
| `consultation:request:declined` | Psychologist → Server | Payload: `{ requestId }`. Server: updates request status → `declined`, emits to patient if online. |
| `consultation:request:declined` | Server → Patient | Payload: `{ requestId, psychologistName }` — show declined message, allow patient to send a new request |
| `consultation:request:cancelled` | Patient → Server | Payload: `{ requestId }`. Patient cancels before psychologist acts. Updates status → `cancelled`. If psychologist is online, dismiss their notification. |
| `consultation:request:pending` | Server → Psychologist (on login) | On psychologist reconnect/login via socket, server checks DB for any `pending` requests directed at them and emits this event with the count + list. |

**Key difference from emergency:**
- Emergency → broadcast to ALL online psychologists, race to accept
- Consultation Request → targeted to ONE specific psychologist, only they see it

---

### 6.5 Chat (`chat.socket.ts`)

| Event | Direction | Description |
|---|---|---|
| `chat:join` | Client → Server | Join room by `consultationId`. Validate: user is participant of this consultation. Update consultation status → `active`. |
| `chat:message` | Client → Server | Payload: `{ consultationId, content, type }`. Save Message to DB. Emit `chat:message` to room. |
| `chat:message` | Server → Room | Payload: `{ messageId, senderId, content, type, fileUrl, timestamp }` |
| `chat:typing` | Client → Server | Emit `chat:typing` to other participant in room |
| `chat:stop_typing` | Client → Server | Emit `chat:stop_typing` to other participant |
| `chat:read` | Client → Server | Mark messages as read in DB |
| `chat:end` | Either → Server | Update consultation status → `completed`, set endTime, calculate duration. Emit `chat:ended` to room. |

**Room naming convention:** `consultation:<consultationId>`

---

### 6.6 WebRTC Signaling (`webrtc.socket.ts`)

> The server here is just a relay — it never processes media. All media goes peer-to-peer.

| Event | Direction | Description |
|---|---|---|
| `webrtc:offer` | Caller → Server | Relay offer SDP to target socket. Payload: `{ targetSocketId, offer }` |
| `webrtc:answer` | Receiver → Server | Relay answer SDP to caller. Payload: `{ targetSocketId, answer }` |
| `webrtc:ice-candidate` | Either → Server | Relay ICE candidate. Payload: `{ targetSocketId, candidate }` |
| `webrtc:end-call` | Either → Server | Notify other participant. Payload: `{ targetSocketId }` |
| `webrtc:call-rejected` | Receiver → Server | Notify caller. |

**How WebRTC works (for your understanding):**
1. Caller creates RTCPeerConnection, creates `offer`, sends via socket
2. Receiver gets offer, creates `answer`, sends via socket
3. Both sides exchange ICE candidates via socket
4. Once ICE completes → direct peer-to-peer connection established
5. Media streams never touch the server

**STUN server (free, use in frontend):**
```
stun:stun.l.google.com:19302
```
For production you'll need a TURN server if users are behind strict NAT.

---

## 7. Middlewares

### auth.middleware.ts
- Extract Bearer token from `Authorization` header
- Verify with `JWT_ACCESS_SECRET`
- Find user from decoded `_id`
- Attach to `req.user`
- Throw 401 if missing/invalid/expired
- **TypeScript note:** extend Express's `Request` type to include `user`. Create a `src/types/express.d.ts` file:
```ts
import { IUser } from '../models/User.model'
declare global {
  namespace Express {
    interface Request {
      user?: IUser
    }
  }
}
```

### role.middleware.ts
- `allowRoles('admin', 'psychologist')` returns middleware
- Checks `req.user.role` against allowed list
- Throw 403 if not allowed

### upload.middleware.ts
- `multer({ storage: memoryStorage() })` — hold file in buffer
- After multer, upload buffer to Cloudinary using `upload_stream`
- Attach Cloudinary result URL to `req.fileUrl`
- Separate upload presets/folders per type (avatar, chat-file)

### error.middleware.ts
- Catch all errors passed via `next(err)`
- If `err instanceof ApiError` → use its statusCode and message
- Else → 500 with generic message
- Log stack trace in development only

---

## 8. Utils

### apiResponse.utils.ts
```ts
// Standard success shape:
{ success: true, statusCode, message, data }
```

### apiError.utils.ts
```ts
// Extends Error:
{ statusCode, message, errors[] }
```

### asyncHandler.utils.ts
```ts
// In TypeScript, type the Request, Response, NextFunction explicitly:
import { Request, Response, NextFunction } from 'express'

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<any>
const asyncHandler = (fn: AsyncHandler) => (req: Request, res: Response, next: NextFunction) =>
  Promise.resolve(fn(req, res, next)).catch(next)
```

### jwt.utils.ts
- `signAccessToken(userId)` → JWT signed with ACCESS_SECRET, expires in ACCESS_EXPIRY
- `signRefreshToken(userId)` → JWT signed with REFRESH_SECRET, expires in REFRESH_EXPIRY
- `verifyToken(token, secret)` → decoded payload or throw

---

## 9. app.ts Setup Order

```
1. import express, cors, cookieParser
2. app.use(cors({ origin: CLIENT_URL, credentials: true }))
3. app.use(express.json({ limit: '16kb' }))
4. app.use(express.urlencoded({ extended: true, limit: '16kb' }))
5. app.use(cookieParser())
6. Mount routes:
   app.use('/api/auth', authRoutes)
   app.use('/api/users', userRoutes)
   app.use('/api/consultations', consultationRoutes)
   app.use('/api/consultation-requests', consultationRequestRoutes)
   app.use('/api/reviews', reviewRoutes)
   app.use('/api/admin', adminRoutes)
7. app.use(errorMiddleware)   ← must be last
```

---

## 10. index.ts Startup Order

```
1. Load dotenv
2. Validate env vars (env.ts)
3. Connect MongoDB
4. Create HTTP server from Express app
5. Attach socket.io to HTTP server
6. Register all socket handlers
7. server.listen(PORT)
```

---

## 11. Learning Resources

| Topic | Resource |
|---|---|
| Express setup | https://expressjs.com/en/starter/basic-routing.html |
| Mongoose models | https://mongoosejs.com/docs/guide.html |
| JWT in Node | https://github.com/auth0/node-jsonwebtoken |
| Refresh token pattern | https://www.youtube.com/watch?v=AcYF18oGn6Y (Hitesh Choudhary) |
| Socket.io basics | https://socket.io/docs/v4/tutorial/introduction |
| Socket.io rooms | https://socket.io/docs/v4/rooms/ |
| Socket.io auth | https://socket.io/docs/v4/middlewares/#sending-credentials |
| Cloudinary Node | https://cloudinary.com/documentation/node_integration |
| multer + cloudinary | https://cloudinary.com/blog/node-js-express-upload-images-cloudinary |
| WebRTC crash course | https://www.youtube.com/watch?v=WmR9IMUD_CY (Fireship) |
| WebRTC + Socket signaling | https://webrtc.org/getting-started/peer-connections |
| bcryptjs | https://github.com/dcodeIO/bcrypt.js |
| TypeScript with Node.js | https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html |
| ts-node-dev | https://github.com/wclr/ts-node-dev |
| Mongoose with TypeScript | https://mongoosejs.com/docs/typescript.html |
| Express TypeScript types | https://expressjs.com/en/resources/frameworks.html |

---

## 12. Build Order (Recommended)

```
Step 0 — TypeScript setup → npm init, install all deps, tsconfig.json, package.json scripts (dev/build/start)
Step 1 — config/         → db.ts, cloudinary.ts, env.ts
Step 2 — types/          → express.d.ts (req.user extension)
Step 3 — utils/          → apiResponse, apiError, asyncHandler, jwt
Step 4 — models/         → User → Consultation → ConsultationRequest → Message → Notification → Review
Step 5 — middlewares/    → auth → role → error (upload later with Cloudinary)
Step 6 — auth            → controller + routes (register, login, logout, refresh)
Step 7 — users           → controller + routes (/me, /me/avatar, /psychologists, /psychologists/:id)
Step 8 — consultations   → controller + routes
Step 9 — consultation-requests → controller + routes
Step 10 — reviews        → controller + routes
Step 11 — admin          → controller + routes
Step 12 — socket/        → index → presence → emergency → request → chat → webrtc
Step 13 — upload.middleware.ts + Cloudinary integration
Step 14 — Test all with Postman/Thunder Client before touching frontend
```

---

## 13. API Contract Summary (for Frontend Sync)

> Frontend must match these exactly — no guessing

**Base URL in dev:** `http://localhost:8000/api`
**Socket URL in dev:** `http://localhost:8000`

**Auth headers:**
```
Authorization: Bearer <accessToken>
```

**Refresh token:** sent automatically via cookie (credentials: true in axios)

**Socket handshake:**
```js
io('http://localhost:8000', {
  auth: { token: accessToken },
  withCredentials: true
})
```

**Standard response shape:**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Login successful",
  "data": { ... }
}
```

**Standard error shape:**
```json
{
  "success": false,
  "statusCode": 401,
  "message": "Unauthorized",
  "errors": []
}
```

---

**Consultation Request flow — exact event names (must match frontend):**
```
Patient emits    → consultation:request           payload: { psychologistId, type, message }
Server emits     → consultation:request:incoming  to that psychologist (if online)
Psychologist emits → consultation:request:accepted  payload: { requestId }
Server emits     → consultation:request:accepted  to patient (if online) — payload: { requestId, consultationId, psychologistName }
Psychologist emits → consultation:request:declined  payload: { requestId }
Server emits     → consultation:request:declined  to patient (if online) — payload: { requestId, psychologistName }
Patient emits    → consultation:request:cancelled  payload: { requestId }
Server emits     → consultation:request:pending   to psychologist on login — payload: { requests: [] }
```

---

## Extra Changes by Ashcroft
The following additions were made beyond the original plan:

### 1. Extra Files
- `src/types/socket.types.ts` — TypeScript interfaces for type-safe socket events and data
- `src/controllers/upload.controller.ts` — Upload controller for chat files (future use)
- `src/routes/upload.routes.ts` — Upload routes for chat files (future use)

### 2. Extra Dependencies
- `uuid` — For generating unique emergency request IDs
- `@types/uuid` — TypeScript types for uuid

### 3. Extra API Routes
- `POST /api/upload/chat/image` — Upload chat images (authenticated)
- `POST /api/upload/chat/document` — Upload chat documents (authenticated)

These additions are optional but useful for future expansion and type safety.
