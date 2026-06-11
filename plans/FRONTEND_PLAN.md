# Bodhi-Mitra — Frontend Plan
> Stack: Vite + React + TypeScript + Tailwind CSS + Socket.io-client + Zustand + Axios
> Migration: React CRA → Vite + TypeScript
> Role rename: student → patient throughout

---

## 1. Folder Structure

```
frontend/
├── public/
│   └── favicon.ico
│
├── src/
│   ├── api/
│   │   ├── axiosInstance.ts            # Axios base config + interceptors
│   │   ├── auth.api.ts                 # login, register, logout, refresh
│   │   ├── user.api.ts                 # /me, /me/avatar, /psychologists, /psychologists/:id
│   │   ├── consultation.api.ts         # history, messages, notes
│   │   ├── consultationRequest.api.ts  # send, cancel, incoming, accept, decline
│   │   ├── review.api.ts               # submit review, get by psychologist
│   │   └── admin.api.ts                # admin endpoints
│   │
│   ├── socket/
│   │   ├── socketInstance.ts      # create socket, connect with token
│   │   ├── presence.socket.ts     # emit/listen online-offline events
│   │   ├── emergency.socket.ts    # emit emergency:request, listen emergency:incoming etc
│   │   ├── request.socket.ts      # send targeted request, listen for accepted/declined
│   │   ├── chat.socket.ts         # join room, send/receive messages, typing
│   │   └── webrtc.socket.ts       # offer/answer/ICE relay events
│   │
│   ├── store/                     # Zustand stores
│   │   ├── auth.store.ts          # user, accessToken, isAuthenticated
│   │   ├── consultation.store.ts  # active consultation, status
│   │   ├── chat.store.ts          # messages[], typing states
│   │   ├── emergency.store.ts     # emergency request state, incoming requests
│   │   └── request.store.ts       # outgoing request (patient), incoming requests (psychologist)
│   │
│   ├── hooks/
│   │   ├── useAuth.ts                    # login/logout/register actions
│   │   ├── useSocket.ts                  # connect/disconnect socket, attach listeners
│   │   ├── useEmergency.ts               # emit emergency, listen for match/timeout
│   │   ├── useConsultationRequest.ts     # send targeted request, listen for accepted/declined
│   │   ├── useChat.ts                    # join room, send message, listen
│   │   ├── useWebRTC.ts                  # peer connection, offer/answer/ICE, streams
│   │   └── useCloudinaryUpload.ts        # upload file to cloudinary via backend
│   │
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Layout.tsx
│   │   │   ├── Navbar.tsx
│   │   │   ├── Footer.tsx
│   │   │   └── AdminLayout.tsx
│   │   │
│   │   ├── common/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Avatar.tsx
│   │   │   ├── Badge.tsx          # online/offline/verified status
│   │   │   ├── Spinner.tsx
│   │   │   └── EmptyState.tsx
│   │   │
│   │   ├── chat/
│   │   │   ├── ChatWindow.tsx     # full chat UI container
│   │   │   ├── MessageBubble.tsx  # individual message
│   │   │   ├── MessageInput.tsx   # text + file attach input
│   │   │   ├── TypingIndicator.tsx
│   │   │   └── ChatHeader.tsx     # participant info + end session button
│   │   │
│   │   ├── call/
│   │   │   ├── CallModal.tsx      # audio/video call overlay
│   │   │   ├── VideoStream.tsx    # local + remote video
│   │   │   └── CallControls.tsx   # mute, camera toggle, end call
│   │   │
│   │   ├── emergency/
│   │   │   ├── EmergencyButton.tsx        # the big red button
│   │   │   ├── EmergencyModal.tsx         # confirm step
│   │   │   ├── EmergencyWaiting.tsx       # waiting for psychologist
│   │   │   └── IncomingEmergency.tsx      # psychologist's accept/decline card
│   │   │
│   │   ├── psychologist/
│   │   │   ├── PsychologistCard.tsx       # card in /our-experts — shows rating, online badge, "Request Consultation" button
│   │   │   ├── OnlineIndicator.tsx        # green/grey dot
│   │   │   └── RequestCard.tsx            # psychologist's incoming request card (accept/decline)
│   │   │
│   │   ├── review/
│   │   │   ├── ReviewForm.tsx             # star selector + comment — shown after chat:ended for patient
│   │   │   ├── ReviewList.tsx             # list of reviews on psychologist profile page
│   │   │   └── StarRating.tsx             # reusable star display (read-only + interactive modes)
│   │   │
│   │   └── request/
│   │       ├── RequestModal.tsx           # patient chooses type (chat/audio/video) + writes message before sending
│   │       └── RequestStatusBanner.tsx    # patient sees "Waiting for Dr. X to accept..." or "Accepted / Declined"
│   │
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   ├── Chat.tsx               # real-time chat page
│   │   ├── PatientDashboard.tsx   # renamed from StudentDashboard
│   │   ├── PsychologistDashboard.tsx
│   │   ├── AdminDashboard.tsx
│   │   ├── Emergency.tsx
│   │   ├── QuickConnect.tsx
│   │   ├── OurExperts.tsx
│   │   ├── AboutUs.tsx
│   │   ├── FAQ.tsx
│   │   ├── ContactUs.tsx
│   │   └── PrivacySafety.tsx
│   │
│   ├── types/
│   │   ├── user.types.ts
│   │   ├── consultation.types.ts
│   │   ├── consultationRequest.types.ts
│   │   ├── review.types.ts
│   │   ├── message.types.ts
│   │   └── socket.types.ts        # all socket event payload types
│   │
│   ├── utils/
│   │   ├── tokenStorage.ts        # get/set/remove accessToken from memory
│   │   └── formatters.ts          # date, duration, name formatters
│   │
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
│
├── index.html
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.ts
└── .env
```

---

## 2. Vite + TypeScript Setup

**Scaffold:**
```bash
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
```

**Additional installs:**
```bash
npm install axios socket.io-client zustand react-router-dom lucide-react
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

**`.env` (frontend):**
```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_SOCKET_URL=http://localhost:8000
```

> All env vars in Vite must start with `VITE_` to be accessible in code.

---

## 3. TypeScript Types

### user.types.ts
```ts
export type Role = 'patient' | 'psychologist' | 'admin'

export interface User {
  _id: string
  name: string
  email: string
  role: Role
  avatar?: string
  isOnline: boolean
  isVerified: boolean
  specializations?: string[]
  bio?: string
  averageRating?: number     // psychologist only
  totalReviews?: number      // psychologist only
}
```

### consultation.types.ts
```ts
export type ConsultationStatus = 'pending' | 'active' | 'completed' | 'cancelled'
export type ConsultationType = 'chat' | 'audio' | 'video'

export interface Consultation {
  _id: string
  patientId: string
  psychologistId: string
  status: ConsultationStatus
  type: ConsultationType
  startTime?: string
  endTime?: string
  duration?: number
}
```

### message.types.ts
```ts
export type MessageType = 'text' | 'image' | 'file'

export interface Message {
  _id: string
  consultationId: string
  senderId: string
  content: string
  type: MessageType
  fileUrl?: string
  fileName?: string
  isRead: boolean
  createdAt: string
}
```

### consultationRequest.types.ts
```ts
export type RequestStatus = 'pending' | 'accepted' | 'declined' | 'expired' | 'cancelled'

export interface ConsultationRequest {
  _id: string
  patientId: string | User        // may be populated
  psychologistId: string | User   // may be populated
  message?: string
  status: RequestStatus
  type: ConsultationType
  createdAt: string
  expiresAt: string
}
```

### review.types.ts
```ts
export interface Review {
  _id: string
  consultationId: string
  patientId: string | User        // may be populated
  psychologistId: string
  rating: number                  // 1–5
  comment?: string
  createdAt: string
}
```

### socket.types.ts
```ts
// Emergency events
export interface EmergencyRequestPayload {
  requestId: string
  patientSocketId: string
  timestamp: string
}

export interface EmergencyMatchedPayload {
  consultationId: string
  psychologistId: string
  psychologistName: string
}

// Chat events
export interface ChatMessagePayload {
  messageId: string
  senderId: string
  content: string
  type: MessageType
  fileUrl?: string
  timestamp: string
}

// WebRTC events
export interface WebRTCOfferPayload {
  targetSocketId: string
  offer: RTCSessionDescriptionInit
}

export interface WebRTCAnswerPayload {
  targetSocketId: string
  answer: RTCSessionDescriptionInit
}

export interface WebRTCIceCandidatePayload {
  targetSocketId: string
  candidate: RTCIceCandidateInit
}

// Consultation Request events
export interface ConsultationRequestIncomingPayload {
  requestId: string
  patientName: string
  type: ConsultationType
  message?: string
  timestamp: string
}

export interface ConsultationRequestAcceptedPayload {
  requestId: string
  consultationId: string
  psychologistName: string
}

export interface ConsultationRequestDeclinedPayload {
  requestId: string
  psychologistName: string
}

export interface ConsultationRequestPendingPayload {
  requests: ConsultationRequest[]
}
```

---

## 4. Axios Setup

### axiosInstance.ts
- `baseURL`: `import.meta.env.VITE_API_BASE_URL`
- `withCredentials: true` — so cookie (refresh token) is sent automatically
- **Request interceptor:** attach `Authorization: Bearer <accessToken>` from store
- **Response interceptor:** on 401 → call `/auth/refresh-token` → retry original request → if refresh also fails → logout user

**Learn:**
- Axios interceptors: https://axios-http.com/docs/interceptors
- Silent token refresh pattern: https://thedutchlab.com/en/blog/using-axios-interceptors-for-refreshing-your-access-token

---

## 5. Zustand Stores

### auth.store.ts
```ts
State:
  user: User | null
  accessToken: string | null
  isAuthenticated: boolean

Actions:
  setUser(user)
  setAccessToken(token)
  logout()
```

### emergency.store.ts
```ts
State:
  requestId: string | null            // patient's active request
  status: 'idle' | 'waiting' | 'matched' | 'timeout'
  incomingRequests: EmergencyRequestPayload[]  // psychologist's list

Actions:
  setRequest(requestId)
  setStatus(status)
  addIncomingRequest(payload)
  removeIncomingRequest(requestId)
  clearRequest()
```

### chat.store.ts
```ts
State:
  consultationId: string | null
  messages: Message[]
  isTyping: boolean               // other participant typing

Actions:
  setConsultation(id)
  addMessage(message)
  setTyping(boolean)
  clearChat()
```

### request.store.ts
```ts
State:
  // Patient side
  outgoingRequest: ConsultationRequest | null   // patient's active pending request
  outgoingStatus: 'idle' | 'pending' | 'accepted' | 'declined' | 'cancelled'

  // Psychologist side
  incomingRequests: ConsultationRequest[]       // all pending requests directed at them

Actions:
  setOutgoingRequest(request)
  setOutgoingStatus(status)
  clearOutgoingRequest()
  addIncomingRequest(request)
  removeIncomingRequest(requestId)
  setIncomingRequests(requests)
```

**Learn Zustand:** https://docs.pmnd.rs/zustand/getting-started/introduction

---

## 6. Socket Architecture (Client-side)

### socketInstance.ts
```ts
// Create socket, do NOT auto-connect
// Connect only after login with token
import { io } from 'socket.io-client'

const socket = io(import.meta.env.VITE_SOCKET_URL, {
  autoConnect: false,
  withCredentials: true,
})

export const connectSocket = (token: string) => {
  socket.auth = { token }
  socket.connect()
}

export const disconnectSocket = () => socket.disconnect()
export default socket
```

### useSocket.ts hook
- On login: `connectSocket(accessToken)`
- On logout: `disconnectSocket()`
- Register global listeners here (presence, system notifications)

### emergency.socket.ts (client)
**Emit functions:**
- `emitEmergencyRequest()` → emits `emergency:request`
- `emitEmergencyCancel(requestId)` → emits `emergency:cancelled`
- `emitEmergencyAccept(requestId)` → emits `emergency:accepted`

**Listen functions:**
- `onEmergencyIncoming(cb)` → `emergency:incoming`
- `onEmergencyMatched(cb)` → `emergency:matched`
- `onEmergencyTaken(cb)` → `emergency:taken`
- `onEmergencyTimeout(cb)` → `emergency:timeout`

### request.socket.ts (client)
**Emit functions:**
- `emitConsultationRequest(payload)` → `consultation:request` — payload: `{ psychologistId, type, message }`
- `emitRequestCancelled(requestId)` → `consultation:request:cancelled`
- `emitRequestAccepted(requestId)` → `consultation:request:accepted` — psychologist side
- `emitRequestDeclined(requestId)` → `consultation:request:declined` — psychologist side

**Listen functions:**
- `onRequestIncoming(cb)` → `consultation:request:incoming` — psychologist receives
- `onRequestAccepted(cb)` → `consultation:request:accepted` — patient receives
- `onRequestDeclined(cb)` → `consultation:request:declined` — patient receives
- `onPendingRequests(cb)` → `consultation:request:pending` — psychologist on login

### chat.socket.ts (client)
**Emit:**
- `emitJoinRoom(consultationId)`
- `emitMessage(payload)`
- `emitTyping(consultationId)`
- `emitStopTyping(consultationId)`
- `emitEndChat(consultationId)`

**Listen:**
- `onMessage(cb)`
- `onTyping(cb)`
- `onStopTyping(cb)`
- `onChatEnded(cb)`

### webrtc.socket.ts (client)
**Emit:**
- `emitOffer(targetSocketId, offer)`
- `emitAnswer(targetSocketId, answer)`
- `emitIceCandidate(targetSocketId, candidate)`
- `emitEndCall(targetSocketId)`

**Listen:**
- `onOffer(cb)` → receive offer from caller
- `onAnswer(cb)` → receive answer
- `onIceCandidate(cb)` → receive candidate
- `onCallEnded(cb)`

---

## 7. WebRTC Hook — useWebRTC.ts

This is the most complex piece. Here's the logic flow:

```
Caller side:
1. getUserMedia() → get local stream
2. new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })
3. Add local tracks to peer connection
4. createOffer() → setLocalDescription(offer)
5. Emit offer via socket
6. On ICE candidate generated → emit via socket
7. On ontrack event → set remote stream to video element

Receiver side:
1. getUserMedia() → get local stream
2. new RTCPeerConnection(...)
3. Add local tracks
4. On offer received via socket → setRemoteDescription(offer)
5. createAnswer() → setLocalDescription(answer)
6. Emit answer via socket
7. On ICE candidate received via socket → addIceCandidate()
8. On ontrack → set remote stream
```

**Hook state:**
```ts
localStream: MediaStream | null
remoteStream: MediaStream | null
callStatus: 'idle' | 'calling' | 'ringing' | 'connected' | 'ended'
isMuted: boolean
isVideoOff: boolean
```

**Learn:**
- WebRTC step by step: https://webrtc.org/getting-started/peer-connections
- Fireship WebRTC video: https://www.youtube.com/watch?v=WmR9IMUD_CY
- Simple peer connections: https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Signaling_and_video_calling

---

## 8. Pages — What Each Page Needs

### Login.tsx / Register.tsx
- Form with controlled inputs (no `<form>` submit, use button onClick)
- Call `auth.api.ts` login/register
- On success: set store, connectSocket, navigate to dashboard

### PatientDashboard.tsx (renamed from StudentDashboard)
- Fetch `/api/users/me` on mount
- Show session history from `/api/consultations/history`
- Show active outgoing request status from `request.store` — if pending, show `RequestStatusBanner`
- Emergency button → `useEmergency` hook
- Listen for `emergency:matched` → navigate to `/chat`
- Listen for `consultation:request:accepted` → navigate to `/chat`
- Listen for `consultation:request:declined` → show declined message, clear request

### PsychologistDashboard.tsx
- Availability toggle → updates `isOnline` via socket presence
- **Emergency tab** — incoming emergency notifications via `emergency:incoming` socket event, accept button → `emitEmergencyAccept` → navigate to `/chat`
- **Requests tab** — incoming ConsultationRequests from `request.store.incomingRequests`. On mount: fetch `GET /consultation-requests/incoming` (for offline-received requests). Listen for `consultation:request:incoming` socket event for real-time new ones. Accept/Decline buttons per request.
- Session history

### Chat.tsx
- On mount: join room via `chat:join`
- Message list from `chat.store`
- MessageInput → `emitMessage`
- Typing detection → debounced `emitTyping`
- Call button → open `CallModal.tsx` → `useWebRTC`
- End session button
- On `chat:ended` event → if user is patient → show `ReviewForm` modal

### Emergency.tsx
- Auth check (redirect if not logged in as patient)
- Confirm step
- On confirm: `emitEmergencyRequest()` → show `EmergencyWaiting`
- On `emergency:matched` → auto-navigate to `/chat`
- On `emergency:timeout` → show timeout message

### OurExperts.tsx
- Fetch `GET /api/users/psychologists` on mount — returns all verified psychologists with rating + online status
- Filter bar: All / Online now / By specialization
- Each psychologist shown in `PsychologistCard` with: avatar, name, specializations, `StarRating` (averageRating + totalReviews count), online badge
- "Request Consultation" button on each card → opens `RequestModal` (patient selects type: chat/audio/video, writes optional message) → calls `consultationRequest.api.ts` POST + emits via socket
- One active request enforced: if patient already has a pending request, button shows "Request Pending" and is disabled
- Clicking a card navigates to a public psychologist profile page showing full bio + `ReviewList`

### AdminDashboard.tsx
- Fetch `/api/admin/users` + `/api/admin/stats`
- Verify/suspend psychologist buttons
- Consultations table
- Reviews overview (flag/remove if needed — future)

---

## 9. Token Storage Strategy

> **Never store accessToken in localStorage** — XSS risk

**Recommended:** Store in Zustand memory (in-RAM). On page refresh it's lost → use the refresh token cookie to silently get a new one.

**Flow on app load:**
```
App mounts → call /auth/refresh-token (cookie sent automatically)
→ success: set new accessToken in store, connectSocket
→ fail: user is logged out, redirect to /login
```

**Implement in:** `App.tsx` useEffect on mount

---

## 10. Route Protection

### ProtectedRoute.tsx component
```ts
// Checks isAuthenticated from store
// Checks user.role matches allowed roles
// Redirects to /login or /unauthorized
```

**Route table:**
| Path | Allowed Roles |
|---|---|
| `/dashboard` | patient |
| `/psychologist` | psychologist |
| `/admin` | admin |
| `/chat` | patient, psychologist |
| `/emergency` | patient |
| `/our-experts` | public |
| `/our-experts/:id` | public — psychologist profile with reviews |
| All others | public |

---

## 11. Cloudinary Upload Flow (Frontend)

1. User selects file (chat attachment or avatar)
2. Frontend sends file to backend: `PATCH /api/users/me/avatar` or via chat message upload endpoint
3. Backend (multer + cloudinary) uploads, returns URL
4. Frontend uses the URL — never uploads directly to Cloudinary from frontend (keeps API keys server-side)

---

## 12. Migration Checklist (CRA → Vite + TS)

- [ ] Scaffold new Vite + React + TS project
- [ ] Install all dependencies
- [ ] Set up Tailwind
- [ ] Copy existing JSX pages one by one, rename to `.tsx`
- [ ] Add TypeScript types gradually (start with `any`, tighten later)
- [ ] Rename all `student` references to `patient`
- [ ] Replace `sessionStorage` auth with Zustand + JWT
- [ ] Replace all mock/hardcoded data with real API calls
- [ ] Replace mock socket events with real socket layer
- [ ] Build OurExperts page with real psychologist listing + rating display
- [ ] Build RequestModal + RequestStatusBanner components
- [ ] Build ReviewForm + ReviewList + StarRating components
- [ ] Add `/our-experts/:id` public profile route
- [ ] Test each page individually before moving to next

---

## 13. Learning Resources

| Topic | Resource |
|---|---|
| Vite + React + TS setup | https://vitejs.dev/guide/ |
| TypeScript basics for React | https://react-typescript-cheatsheet.netlify.app/ |
| Zustand | https://docs.pmnd.rs/zustand/getting-started/introduction |
| React Router v6 | https://reactrouter.com/en/main/start/tutorial |
| Axios interceptors | https://axios-http.com/docs/interceptors |
| Socket.io client | https://socket.io/docs/v4/client-installation/ |
| WebRTC crash course | https://www.youtube.com/watch?v=WmR9IMUD_CY |
| WebRTC MDN guide | https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Signaling_and_video_calling |
| Cloudinary React upload | https://cloudinary.com/documentation/react_integration |
| Tailwind v3 docs | https://tailwindcss.com/docs/installation |

---

## 14. Client ↔ Server Contract Summary

> This section ensures nothing mismatches between frontend and backend

**HTTP:**
- Frontend base URL: `import.meta.env.VITE_API_BASE_URL` → `http://localhost:8000/api`
- Always send: `Authorization: Bearer <token>` header
- Always set: `withCredentials: true` in Axios (for cookie)

**Socket:**
- Connect to: `import.meta.env.VITE_SOCKET_URL` → `http://localhost:8000`
- Send in handshake: `{ auth: { token: accessToken } }`
- Connect AFTER login, disconnect on logout

**Emergency flow — exact event names (must match backend):**
```
Patient emits    → emergency:request
Server emits to all psychologists → emergency:incoming
Psychologist emits → emergency:accepted
Server emits to patient  → emergency:matched
Server emits to others   → emergency:taken
Patient emits    → emergency:cancelled
Server emits to patient  → emergency:timeout
```

**Chat flow — exact event names:**
```
Client emits  → chat:join        payload: { consultationId }
Client emits  → chat:message     payload: { consultationId, content, type }
Server emits  → chat:message     payload: { messageId, senderId, content, type, fileUrl, timestamp }
Client emits  → chat:typing      payload: { consultationId }
Server emits  → chat:typing      payload: { senderId }
Client emits  → chat:end         payload: { consultationId }
Server emits  → chat:ended       payload: { consultationId, duration }
```

**WebRTC flow — exact event names:**
```
Caller emits  → webrtc:offer         payload: { targetSocketId, offer }
Server relays → webrtc:offer         to target
Receiver emits → webrtc:answer       payload: { targetSocketId, answer }
Server relays → webrtc:answer        to caller
Either emits  → webrtc:ice-candidate payload: { targetSocketId, candidate }
Server relays → webrtc:ice-candidate to other
Either emits  → webrtc:end-call      payload: { targetSocketId }
Server relays → webrtc:end-call      to other
```

**Consultation Request flow — exact event names:**
```
Patient emits    → consultation:request              payload: { psychologistId, type, message }
Server emits     → consultation:request:incoming     to psychologist (if online) — payload: { requestId, patientName, type, message, timestamp }
Psychologist emits → consultation:request:accepted   payload: { requestId }
Server emits     → consultation:request:accepted     to patient (if online) — payload: { requestId, consultationId, psychologistName }
Psychologist emits → consultation:request:declined   payload: { requestId }
Server emits     → consultation:request:declined     to patient (if online) — payload: { requestId, psychologistName }
Patient emits    → consultation:request:cancelled    payload: { requestId }
Server emits     → consultation:request:pending      to psychologist on login — payload: { requests: [] }
```

**Review flow (REST only, no socket needed):**
```
Patient calls  → POST /api/reviews   body: { consultationId, rating, comment }
Anyone calls   → GET /api/reviews/psychologist/:id   → paginated reviews list
```
