---
name: resilient-api-client
description: Build resilient, typed TypeScript HTTP/REST API clients with AbortSignal cancellation, HTTP 429 Retry-After exponential backoff, bounded timeouts, and structured domain error classes (isAuthError, isRateLimited, isNetworkError). Use when creating or hardening fetch wrappers, fixing flaky rate-limited API calls, preventing setState-after-unmount races, or designing UI-friendly API error handling. Do not use for GraphQL Apollo/Relay caches or WebSocket streaming clients.
license: MIT
compatibility: Works in Node.js 20+, browsers, and React Native / Expo using standard Fetch and AbortController APIs.
metadata:
  author: aedriansagap
  version: "1.0.0"
  category: api-engineering
---

# Resilient Typed HTTP/REST API Client

Design zero-dependency `fetch` wrappers that cancel cleanly on navigation/search changes, respect rate limits (`429 Retry-After`), never retry fatal client mistakes (`401`/`403`/`404`), and surface predictable typed errors to UI layers.

## Five Non-Negotiable Client Rules

1. **Abort Everything Cleanly**: Accept an optional `signal?: AbortSignal` on every client function—and pass it to **both** `fetch(url, { signal })` AND any retry `sleep(ms, signal)` timer so cancelled requests never linger in memory or fire stale retries.
2. **Never Swallow `AbortError`**: Re-throw `AbortError` unchanged so callers (like TanStack Query or `useEffect` cleanup) distinguish intentional cancellation from network outages.
3. **Retry Narrowly & Respect `Retry-After`**:
   - Retry **only** idempotent reads (or explicitly opt-in requests) on `429 Too Many Requests` and transient `502`/`503`/`504` responses.
   - Never retry `400`, `401`, `403`, `404`, or `422`.
   - Cap retry attempts (default `3`) and cap per-retry wait (e.g., `<= 5000 ms` on interactive mobile/web clients) with jittered exponential backoff when `Retry-After` is absent.
4. **Normalize Errors Into One Typed Class**: Wrap HTTP and network failures in a single `ApiError` with boolean flags (`isAuthError`, `isRateLimited`, `isNetworkError`, `status`) so screens never inspect raw `error.message` strings.
5. **Safe Empty-Body Decoding**: Handle `204 No Content` and empty `DELETE`/`PATCH` responses without throwing `SyntaxError: Unexpected end of JSON input`.

## Implementation Steps

### 1. Define the Typed `ApiError` Hierarchy

Export a single `ApiError extends Error` class carrying `status`, `isAuthError`, `isRateLimited`, `isNetworkError`, and safe human-readable messages. Read [references/typed-error-hierarchy.md](references/typed-error-hierarchy.md) for the reference implementation and safe JSON/text decoding pattern.

### 2. Implement Abortable Retry & Backoff Plumbing

Build an abort-aware `sleep(ms, signal)` helper and centralized `requestJson<T>(url, init, options)` transport function that parses numeric and HTTP-date `Retry-After` headers. Read [references/retry-and-abort-patterns.md](references/retry-and-abort-patterns.md) for the exact TypeScript implementation.

### 3. Wire With React Query or Debounced Search

- In TanStack Query, forward the `({ signal }) => fetchItems(query, { signal })` parameter directly into your API client so query cancellation aborts in-flight HTTP requests automatically.
- In custom `useEffect` hooks, create a `new AbortController()`, pass `controller.signal`, and call `controller.abort()` in the cleanup callback.

## Verification Gate

Write deterministic unit tests (mocking global `fetch`) confirming:
1. `429` with `Retry-After: 1` retries and resolves on the second attempt.
2. `401` / `404` fails immediately on attempt 1 with `isAuthError: true` / `status: 404` (zero retries).
3. Aborting `AbortController` during backoff rejects immediately with `AbortError` without waiting for the sleep timer.
4. `204 No Content` resolves cleanly without JSON parse failures.
