# Migrating Legacy Magic Strings Without Breaking Production Data

Legacy databases frequently contain historical status spellings (e.g., `"For Approval"`, `"Pending"`, `"PENDING_APPROVAL"`, or numeric codes `1`, `2`, `3`). Never rewrite historical rows and application code in one risky jump.

## 1. Add a Normalization Boundary (`parseLegacyStatus`)

Map legacy aliases cleanly at the data-read boundary while writing only canonical codes going forward (or keeping DB wire codes isolated inside one mapper):

```ts
const LEGACY_STATUS_MAP: Record<string, RequestStatus> = {
  draft: RequestStatus.Draft,
  'for approval': RequestStatus.Submitted,
  pending: RequestStatus.Submitted,
  submitted: RequestStatus.Submitted,
  'in review': RequestStatus.InReview,
  approved: RequestStatus.Approved,
  rejected: RequestStatus.Rejected,
  completed: RequestStatus.Completed,
  cancelled: RequestStatus.Cancelled,
};

export function normalizeStatus(raw: string | null | undefined): RequestStatus | null {
  if (!raw) return null;
  return LEGACY_STATUS_MAP[raw.trim().toLowerCase()] ?? null;
}
```

## 2. Separate Storage Codes from UI Labels

Never match business logic against human-facing display labels (`"In Review"`, `"Waiting for IT"`). Keep a dedicated presentation map:

```ts
export const STATUS_DISPLAY: Record<RequestStatus, { label: string; tone: 'neutral' | 'info' | 'success' | 'danger' }> = {
  DRAFT: { label: 'Draft', tone: 'neutral' },
  SUBMITTED: { label: 'Submitted', tone: 'info' },
  IN_REVIEW: { label: 'In Review', tone: 'info' },
  APPROVED: { label: 'Approved', tone: 'success' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
};
```

## 3. Guard Against Concurrency Races

Even with a valid in-memory transition check, two reviewers can click **Approve** and **Reject** simultaneously. Enforce optimistic concurrency in the database update:

```sql
UPDATE dbo.Requests
SET StatusCode = @NextStatus, UpdatedAt = SYSUTCDATETIME()
WHERE RequestId = @RequestId
  AND StatusCode = @ExpectedCurrentStatus;
-- Require @@ROWCOUNT = 1; otherwise return 409 Conflict!
```
