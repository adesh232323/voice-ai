# Architecture & Design Document

## 1. Idempotency

- For **Sessions Upsert**, we utilize Mongoose's `findOneAndUpdate` operation with `$setOnInsert`. Subsequent requests with the same `sessionId` will safely return the existing matched session, acting essentially as a no-op update without duplicating data payloads.
- **Event duplicates** are prevented via unique compound indexes (`sessionId`, `eventId`) mapping internally. Duplicate event creations gracefully catch the native `11000` MongoDB collision error, logging no issue, but redirecting execution to returning the existing match successfully.
- For **Completing Sessions**, a conditional `$ne: 'completed'` guard validates operations to guarantee it is only finalized once, safely omitting modifications if subsequently invoked on the equivalent session ID.

## 2. Concurrency

When parallel requests execute natively, atomic MongoDB operations seamlessly enforce safety:
- **`findOneAndUpdate`**: ensures native document-level locking mapping to a single insert while processing identical session upserts rapidly.
- Standard unique compound event indexes intrinsically block parallel duplicative entries.

## 3. Database Indexes

Three strategic index configurations were established for maximum runtime stability and efficient read distribution:

| Collection | Index | Priority | Characteristics | Objective
|---|---|---|---|---|
| `sessions` | `{ sessionId: 1 }` | Fast Upsert | **Unique** | Idempotently guarantee uniquely mapped session initialization. |
| `conversation_events` | `{ sessionId: 1, eventId: 1 }` | Dedup Handling | **Unique Compound** | Safely duplicate-filter mapped events payload within individual sessions. |
| `conversation_events` | `{ sessionId: 1, timestamp: 1 }` | Pagination | **Compound** | Enables properly structured API sequence sorts to rapidly fetch queries by chronological context limit. |

## 4. Scalability

System bottlenecks will most likely surface structurally near maximum concurrent write/events limit over individual sessions. Mitigation implementations consider:
- Mapping document structures using native **Sharding on `sessionId`**, enforcing horizontal isolation scale evenly.
- Configuring explicit runtime **Read Replicas** for long-lived reporting analysis querying independent metrics.
- Deploying **TTL Indexes** naturally culling stale, abandoned, or irrelevant cached data.
- Establishing external Redis caching for active `status` evaluation without continuous MongoDB polls.

## 5. Explicitly Out of Scope

- Standardized Auth & explicit user-based RBAC evaluation contexts.
- Edge-network rate-limiting and connection protections.
- Client runtime duplex WebSocket streaming mappings.
- Direct Event Replay & background workflow queue job processing architecture (`SQS`, native `Bull` setups).
