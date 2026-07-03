---
name: Shared OAuth2Client race condition
description: Never reuse a single module-level OAuth2Client (or similar stateful SDK client) across requests for different users.
---

A module-global `OAuth2Client` (google-auth-library) whose `.setCredentials()`
is called per-request is unsafe in Node.js: concurrent requests interleave on
`await`, so user A's credentials can be overwritten by user B's request before
user A's API call executes, sending one user's data to another user's external
account.

**Why:** Found in `server/google-calendar.ts` — export/import/verify helpers
all mutated one shared client instance, creating a cross-account calendar
data leak/mixup under concurrent requests.

**How to apply:** Any per-user external API client that holds mutable auth
state (OAuth tokens, API keys set via a setter) must be constructed fresh
per call/request (factory function), never stored as a shared module-level
singleton whose credentials get swapped at runtime.
