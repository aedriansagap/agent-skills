# Abortable Backoff & `Retry-After` Parsing Patterns

## Abort-Aware `sleep(ms, signal)`

Standard `setTimeout` sleeps leak timers and delay teardown when a component unmounts or a user types a new search query. Always bind the `AbortSignal`:

```ts
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
```

## Parsing `Retry-After` Safely (Seconds or HTTP-Date)

```ts
export function parseRetryAfterMs(
  headerValue: string | null,
  fallbackAttempt: number,
  maxDelayMs = 5000
): number {
  if (headerValue) {
    const seconds = Number(headerValue);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(seconds * 1000, maxDelayMs);
    }
    const parsedDate = Date.parse(headerValue);
    if (Number.isFinite(parsedDate)) {
      const delta = parsedDate - Date.now();
      if (delta > 0) return Math.min(delta, maxDelayMs);
    }
  }
  // Exponential backoff with light jitter: ~1s, ~2s, ~4s (capped)
  const base = Math.pow(2, fallbackAttempt) * 1000;
  const jitter = Math.floor(Math.random() * 250);
  return Math.min(base + jitter, maxDelayMs);
}
```

## Centralized `requestJson<T>` Transport

```ts
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

export async function requestJson<T>(
  url: string,
  init: RequestInit,
  options?: { retry?: boolean; maxAttempts?: number }
): Promise<T> {
  const maxAttempts = options?.retry === false ? 1 : (options?.maxAttempts ?? 3);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    let response: Response;
    try {
      response = await fetch(url, init);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') throw err;
      throw new ApiError('Network request failed. Check your connection.', 0, {
        isNetworkError: true,
      });
    }

    if (RETRYABLE_STATUSES.has(response.status) && attempt < maxAttempts - 1) {
      const delayMs = parseRetryAfterMs(
        response.headers.get('Retry-After'),
        attempt
      );
      await sleep(delayMs, init.signal ?? undefined);
      continue;
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw ApiError.fromResponse(response.status, detail || response.statusText);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const raw = await response.text();
    if (!raw.trim()) return undefined as T;
    return JSON.parse(raw) as T;
  }

  throw new ApiError('Request exhausted retry attempts.', 0);
}
```
