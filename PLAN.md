# Implementation Plan — Conversation Session Service

> **Stack**: TypeScript · NestJS · MongoDB (Atlas)
> **Role**: Senior Backend Engineer

---

## 1. Overview

Build a backend service for a Voice AI platform that manages conversation sessions and their events. Each incoming call creates a session, and sessions receive multiple events over time.

### Key Technical Challenges
- **Idempotency**: Session create/complete and event add must be safe to retry
- **Concurrency**: Parallel requests must not create duplicates or corrupt state
- **Pagination**: Events must be returned in timestamp order with pagination support

---

## 2. Architecture

```
Controller  →  Service  →  Repository  →  MongoDB (Mongoose)
   (HTTP)      (Logic)      (Adapter)       (Atlas)
```

| Layer | Responsibility |
|---|---|
| **Controller** | HTTP request/response. Thin — delegates to service. Uses DTOs. |
| **Service** | Business logic, validation, orchestration. Throws HTTP exceptions. |
| **Repository** | Data access abstraction. Abstract class as DI token + Mongoose implementation. |

---

## 3. Domain Models

### ConversationSession

| Field | Type | Notes |
|---|---|---|
| `sessionId` | `string` | Unique, externally provided |
| `status` | `'initiated' \| 'active' \| 'completed' \| 'failed'` | Lifecycle state |
| `language` | `string` | e.g., `en`, `fr` |
| `startedAt` | `Date` | Set on creation |
| `endedAt` | `Date \| null` | Set on completion |
| `metadata` | `Record<string, unknown>` | Optional |

### ConversationEvent

| Field | Type | Notes |
|---|---|---|
| `eventId` | `string` | Unique **per session** |
| `sessionId` | `string` | Reference to session |
| `type` | `'user_speech' \| 'bot_speech' \| 'system'` | Event category |
| `payload` | `Record<string, unknown>` | Arbitrary event data |
| `timestamp` | `Date` | When the event occurred |

---

## 4. Project Structure

```
├── src/
│   ├── main.ts                                    # Bootstrap (pipes, port)
│   ├── app.module.ts                              # Root module
│   │
│   ├── database/                                  # MongoDB connection
│   │   └── database.module.ts                     # MongooseModule.forRoot()
│   │
│   ├── sessions/                                  # Session feature module
│   │   ├── sessions.module.ts
│   │   ├── sessions.controller.ts
│   │   ├── sessions.controller.spec.ts
│   │   ├── sessions.service.ts
│   │   ├── sessions.service.spec.ts
│   │   ├── session.entity.ts                      # Domain entity
│   │   ├── session.repository.ts                  # Abstract repository
│   │   ├── session.repository.mongoose.ts         # Mongoose implementation
│   │   ├── session.repository.mongoose.spec.ts
│   │   ├── session.schema.ts                      # Mongoose schema + indexes
│   │   └── dto/
│   │       ├── create-session.dto.ts
│   │       └── get-session-query.dto.ts
│   │
│   ├── conversation-events/                       # Event feature module
│   │   ├── conversation-events.module.ts
│   │   ├── conversation-event.entity.ts
│   │   ├── conversation-event.repository.ts
│   │   ├── conversation-event.repository.mongoose.ts
│   │   ├── conversation-event.repository.mongoose.spec.ts
│   │   ├── conversation-event.schema.ts
│   │   └── dto/
│   │       └── add-event.dto.ts
│   │
│   └── common/
│       └── dto/
│           └── pagination-query.dto.ts
│
├── test/
│   └── integration/
│       └── sessions.integration.spec.ts
│
├── DESIGN.md
├── README.md
└── ...config files (tsconfig, eslint, prettier)
```

---

## 5. API Endpoints

### 5.1 Create or Upsert Session — `POST /sessions`

| Aspect | Detail |
|---|---|
| **Body** | `{ sessionId: string, language: string, metadata?: object }` |
| **Success** | `201 Created` → full session object |
| **Idempotency** | If `sessionId` exists → return existing session (no modification) |
| **Concurrency** | MongoDB `findOneAndUpdate` with `$setOnInsert` + `upsert: true` |

### 5.2 Add Event to Session — `POST /sessions/:sessionId/events`

| Aspect | Detail |
|---|---|
| **Body** | `{ eventId: string, type: 'user_speech'\|'bot_speech'\|'system', payload: object, timestamp?: string }` |
| **Success** | `201 Created` → full event object |
| **Validation** | Session must exist (`404`), `eventId` unique per session |
| **Idempotency** | Duplicate `eventId` → return existing event (catch MongoDB 11000 error) |

### 5.3 Get Session with Events — `GET /sessions/:sessionId?page=1&limit=20`

| Aspect | Detail |
|---|---|
| **Success** | `200 OK` → `{ session: {...}, events: [...], pagination: { page, limit, total } }` |
| **Events** | Ordered by `timestamp` ascending |
| **Pagination** | Offset-based: `skip = (page - 1) * limit` |
| **Not Found** | `404` if session doesn't exist |

### 5.4 Complete Session — `POST /sessions/:sessionId/complete`

| Aspect | Detail |
|---|---|
| **Success** | `200 OK` → updated session object |
| **Behavior** | Sets `status: 'completed'`, `endedAt: now()` |
| **Idempotency** | Already completed → return session as-is (no error) |
| **Concurrency** | Conditional update: `{ status: { $ne: 'completed' } }` |

---

## 6. MongoDB Index Strategy

| Collection | Index | Type | Purpose |
|---|---|---|---|
| `sessions` | `{ sessionId: 1 }` | **Unique** | Idempotent upsert, O(1) lookup |
| `conversation_events` | `{ sessionId: 1, eventId: 1 }` | **Unique compound** | Dedup events per session |
| `conversation_events` | `{ sessionId: 1, timestamp: 1 }` | **Compound** | Sorted pagination queries |

---

## 7. Idempotency & Concurrency Strategy

### Session Upsert

```typescript
await sessionModel.findOneAndUpdate(
  { sessionId: data.sessionId },
  { $setOnInsert: { ...newSessionData } },
  { upsert: true, new: true },
);
```

- **First request**: Creates a new document
- **Subsequent requests**: `$setOnInsert` is a no-op, returns existing doc
- **Concurrent requests**: MongoDB document-level locking ensures only one insert

### Event Dedup

```typescript
try {
  return await eventModel.create({ sessionId, eventId, type, payload, timestamp });
} catch (error) {
  if (error.code === 11000) {
    return await eventModel.findOne({ sessionId, eventId });
  }
  throw error;
}
```

### Session Complete

```typescript
const doc = await sessionModel.findOneAndUpdate(
  { sessionId, status: { $ne: 'completed' } },
  { $set: { status: 'completed', endedAt: new Date() } },
  { new: true },
);
if (!doc) {
  const existing = await sessionModel.findOne({ sessionId });
  return existing; // already completed or not found
}
```

---

## 8. Test Strategy

### Unit Tests (co-located `.spec.ts`)

| File | What's Tested |
|---|---|
| `sessions.service.spec.ts` | Upsert idempotency, complete logic, getSessionWithEvents, 404 handling |
| `sessions.controller.spec.ts` | Route delegation, HTTP status codes |
| `session.repository.mongoose.spec.ts` | Upsert behavior, duplicate handling, complete idempotency |
| `conversation-event.repository.mongoose.spec.ts` | Event creation, duplicate rejection, pagination |

### Integration Tests

| File | Scenario |
|---|---|
| `sessions.integration.spec.ts` | Full lifecycle: create → add events → get with pagination → complete → verify idempotency |

### Test Infrastructure
- `mongodb-memory-server` for all tests — no real DB needed
- Tests fully isolated, no external service dependencies

---

## 9. Documentation Deliverables

### DESIGN.md — Answers to 5 required questions:
1. **Idempotency** — `$setOnInsert` for sessions, unique compound index for events, conditional update for complete
2. **Concurrency** — MongoDB document-level locking + atomic operations
3. **Indexes** — 3 strategic indexes (see Section 6)
4. **Scaling** — Sharding on `sessionId`, read replicas, TTL indexes, caching
5. **Out of scope** — Auth, rate-limiting, WebSocket streaming, event replay, background jobs

### README.md
- Prerequisites (Node.js 18+, MongoDB Atlas)
- Setup and run instructions
- How to test
- Assumptions made

---

## 10. Verification

```bash
npm run lint
npm run build
npm test
npm run test:integration
```
