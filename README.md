# Conversation Session Service

A robust, enterprise-ready backend service deployed via NestJS orchestrating conversation sessions mapped closely with event-driven data aggregation architecture via MongoDB.

## Features

- **Idempotency Execution Patterns**: Gracefully resolves identical parallel or duplicate sequence event requests safely using strict native index logic mapping and single-transaction document upsert paths mapping `11000` failures optimally.
- **Data Validation Pipelines**: Extensively validates and scopes HTTP request structures executing strict typed DTO filtering parameters utilizing generic `class-validator` metadata rules.
- **REST Interfacing**: Simplifies CRUD boundaries structurally encapsulating sessions dynamically and generating bounded query limits matching scalable architectures.

## Prerequisites

- **Node.js**: `v24+` runtime execution mapping.
- **MongoDB Database**: Accessible standard Atlas URI deployment scaling. Local Docker equivalents match seamlessly.

## Getting Started

1. **Install Modules**
```bash
npm install
```

2. **Run Application Environments**
```bash
# Set Env Path to configure MongoDB targets
export MONGODB_URI=mongodb://127.0.0.1:27017/conversation_service

# Initialize
npm run start:dev
```

## Testing Protocol

- Requires a real MongoDB instance. Ensure `MONGODB_URI` is set in your `.env` file before running the tests. The tests include automatic teardown logic to keep the database clean.

```bash
# Execute Integration Flow Runtime
npm run test:integration

# Lint Validations
npm run lint
```

## Architectural Assumptions

- **Idempotency Control**: Implemented naturally using Database locking indices constraints over Redis mapping locks reducing architectural latency constraints.
- **Scalability Options**: Session architecture is horizontally distinct making it directly sharding ready without schema changes mapping limits natively. Event limits assume `<1M` arrays generally filtered via offsets natively without MapReduce overhead constraints.
