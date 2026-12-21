---
name: react-native-offline-cache
description: Implement offline-first TanStack Query v5 persistence with AsyncStorage, privacy-safe query filtering, and hardware-backed expo-secure-store token storage with automatic migration in Expo and React Native apps. Use when adding offline support, persisting React Query caches across restarts, migrating auth tokens from AsyncStorage to SecureStore, or debugging lost cache on cold launch. Do not use for SQLite/WatermelonDB relational sync engines or Next.js SSR caching.
license: MIT
compatibility: Requires React Native / Expo with @tanstack/react-query v5 and @react-native-async-storage/async-storage.
metadata:
  author: aedriansagap
  version: "1.0.0"
  category: mobile-data
---

# React Native Offline Cache & Secure Auth Storage

Persist public API data offline across app restarts with TanStack Query v5 while keeping credentials and private user queries safely isolated.

## Core Security & Persistence Invariants

Never violate these four rules:

1. **`gcTime >= maxAge`**: TanStack Query garbage-collects inactive queries after `gcTime`. If `gcTime` is shorter than persistence `maxAge`, restored cache entries vanish immediately on hydration.
2. **Never persist auth tokens in `AsyncStorage`**: Use `expo-secure-store` on iOS/Android with a valid key (alphanumeric, `.`, `-`, `_` only — **no `@` prefix**), and silently migrate any legacy `AsyncStorage` token once on read.
3. **Never persist private user queries to unencrypted `AsyncStorage`**: Filter persisted queries with an explicit `shouldPersistQuery` predicate that persists successful public catalog/detail queries and excludes private account lists, tokens, and volatile random endpoints.
4. **Set `networkMode: 'offlineFirst'`**: Without it, TanStack Query pauses queries offline instead of serving hydrated cache entries cleanly.

## Implementation Steps

### 1. Install SDK-Compatible Packages

In Expo projects, always use `npx expo install` so native module versions match the installed Expo SDK:

```bash
npx expo install @react-native-async-storage/async-storage expo-secure-store
npm install @tanstack/react-query @tanstack/react-query-persist-client @tanstack/query-async-storage-persister
```

Confirm `"expo-secure-store"` is registered in `app.json` under `expo.plugins`.

### 2. Configure `queryClient.ts` with Privacy-Safe Persistence

Create a dedicated `src/query/queryClient.ts` exporting `queryClient`, `shouldPersistQuery`, and `queryPersistOptions`:

- Set `staleTime` to a sensible freshness window (e.g. `5 * 60 * 1000` — 5 minutes).
- Set `gcTime` equal to or greater than `maxAge` (e.g. `24 * 60 * 60 * 1000` — 24 hours).
- Set `networkMode: 'offlineFirst'` on default `queries`.
- Throttle `createAsyncStoragePersister` writes (`throttleTime: 1000`) to avoid saturating the JS bridge during rapid scrolling.
- Export `shouldPersistQuery(query)` so it can be unit-tested directly.

Read [references/persistence-policy.md](references/persistence-policy.md) for the complete reference implementation, cache-buster versioning, and logout teardown patterns.

### 3. Swap Root Provider in `App.tsx`

Replace `<QueryClientProvider client={queryClient}>` with `<PersistQueryClientProvider>`:

```tsx
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient, queryPersistOptions } from './src/query/queryClient';

<PersistQueryClientProvider
  client={queryClient}
  persistOptions={queryPersistOptions}
>
  {children}
</PersistQueryClientProvider>
```

Keep `ErrorBoundary` outside `PersistQueryClientProvider` so hydration or provider crashes are still caught cleanly.

### 4. Isolate Auth Tokens in `expo-secure-store`

Create `src/utils/tokenStorage.ts` wrapping `expo-secure-store` with:

- `isAvailableAsync()` guard (falls back gracefully on web or unsupported runtimes).
- Automatic one-time migration from legacy `@app_auth_token` in `AsyncStorage` → `app_auth_token` in `SecureStore`, deleting the legacy plaintext entry after write succeeds.
- Full cleanup in `clearStoredAuthToken()` removing both SecureStore and any stale legacy key.

Read [references/secure-token-migration.md](references/secure-token-migration.md) for the drop-in `tokenStorage.ts` helper and Jest mock setup.

## Verification Checklist

1. **Cold offline restart test**: Browse 2 screens online, switch device to airplane mode, force-close and reopen the app — cached public screens render immediately without a blocking error.
2. **Privacy boundary unit test**: Assert `shouldPersistQuery` returns `true` for public `success` queries and `false` for private/auth keys, `pending`, and `error` queries.
3. **Token migration unit test**: Seed legacy `AsyncStorage` key, call `getStoredAuthToken()`, verify `SecureStore.setItemAsync` received the trimmed token without `@` in the key name, and verify the legacy `AsyncStorage` key was deleted.
4. **Sign-out hygiene**: Verify logout removes all private query keys via `queryClient.removeQueries(...)` and clears stored tokens.
