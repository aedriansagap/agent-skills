# Typed `ApiError` Hierarchy & UI Mapping

## Reference `ApiError` Class

```ts
export class ApiError extends Error {
  readonly status: number;
  readonly isAuthError: boolean;
  readonly isRateLimited: boolean;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    status: number,
    options?: { isNetworkError?: boolean }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isAuthError = status === 401 || status === 403;
    this.isRateLimited = status === 429;
    this.isNetworkError = Boolean(options?.isNetworkError);
  }

  static fromResponse(status: number, detail: string): ApiError {
    if (status === 401) {
      return new ApiError('Session or API token is invalid or expired.', status);
    }
    if (status === 403) {
      return new ApiError('You do not have permission for this action.', status);
    }
    if (status === 429) {
      return new ApiError('Rate limit reached. Please wait a moment and try again.', status);
    }
    return new ApiError(`API error (${status}): ${detail}`, status);
  }
}
```

## Pairing With TanStack Query `retry`

Never let TanStack Query blindly retry `401`/`403`/`404` errors (which delays error feedback and burns API quota):

```ts
retry: (failureCount, error: unknown) => {
  if (error instanceof ApiError) {
    if (error.isAuthError || error.status === 404 || error.status === 400) {
      return false;
    }
  }
  return failureCount < 2;
}
```

## Detecting Abort Errors Safely in UI Catch Blocks

```ts
export function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}
```

Always return early when `isAbortError(err)` is true so unmounted or superseded requests never show error banners.
