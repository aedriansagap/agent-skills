# TanStack Query v5 Offline Persistence Policy

## Reference `src/query/queryClient.ts`

```ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Query, QueryClient } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import type { PersistQueryClientProviderProps } from '@tanstack/react-query-persist-client';

const FIVE_MINUTES_MS = 5 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Query key prefixes excluded from unencrypted AsyncStorage persistence.
 * Keep private user records, tokens, and volatile random feeds memory-only.
 */
const NON_PERSISTED_QUERY_KEYS = new Set<string>([
  'userList',
  'userListEntry',
  'userProfile',
  'randomQuote',
]);

export function shouldPersistQuery(query: Query): boolean {
  if (query.state.status !== 'success') return false;
  const rootKey = query.queryKey[0];
  if (typeof rootKey !== 'string') return false;
  return !NON_PERSISTED_QUERY_KEYS.has(rootKey);
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: FIVE_MINUTES_MS,
      // CRITICAL: gcTime must be >= persistOptions.maxAge
      gcTime: ONE_DAY_MS,
      networkMode: 'offlineFirst',
      retry: (failureCount, error: unknown) => {
        const status = (error as { status?: number } | null)?.status;
        if (status === 401 || status === 403 || status === 404) return false;
        return failureCount < 2;
      },
      refetchOnReconnect: true,
      refetchOnWindowFocus: false,
    },
  },
});

export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: '@app_query_cache_v1',
  throttleTime: 1000,
});

export const queryPersistOptions: PersistQueryClientProviderProps['persistOptions'] =
  {
    persister: asyncStoragePersister,
    maxAge: ONE_DAY_MS,
    buster: 'v1',
    dehydrateOptions: {
      shouldDehydrateQuery: shouldPersistQuery,
    },
  };
```

## Cache Schema Busting

When a data model changes in a breaking way (for example, renaming response fields consumed by screens), increment `buster: 'v2'` (or bump the storage key `@app_query_cache_v2`). TanStack Query automatically discards stale cache payloads whose buster does not match.

## Logout & Account Switch Hygiene

Always purge private queries from memory on sign-out or account switch:

```ts
for (const key of ['userList', 'userListEntry', 'userProfile']) {
  queryClient.removeQueries({ queryKey: [key] });
}
```

If an app ever opts into persisting authenticated data (not recommended for unencrypted `AsyncStorage`), you must also call `await asyncStoragePersister.removeClient()` on sign-out.
