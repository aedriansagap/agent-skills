# Explicit Transition Table Pattern (TypeScript & C#)

## TypeScript Reference (`src/domain/workflow/requestWorkflow.ts`)

```ts
export const RequestStatus = {
  Draft: 'DRAFT',
  Submitted: 'SUBMITTED',
  InReview: 'IN_REVIEW',
  Approved: 'APPROVED',
  Rejected: 'REJECTED',
  Completed: 'COMPLETED',
  Cancelled: 'CANCELLED',
} as const;

export type RequestStatus = (typeof RequestStatus)[keyof typeof RequestStatus];

export const RequestAction = {
  Submit: 'SUBMIT',
  StartReview: 'START_REVIEW',
  Approve: 'APPROVE',
  Reject: 'REJECT',
  Complete: 'COMPLETE',
  Cancel: 'CANCEL',
} as const;

export type RequestAction = (typeof RequestAction)[keyof typeof RequestAction];

export interface TransitionContext {
  actorRole: 'requester' | 'reviewer' | 'admin';
  reason?: string;
}

interface TransitionRule {
  from: RequestStatus;
  action: RequestAction;
  to: RequestStatus;
  activityCode: string;
  allowedRoles: readonly TransitionContext['actorRole'][];
  guard?: (ctx: TransitionContext) => string | null;
}

const RULES: readonly TransitionRule[] = [
  {
    from: RequestStatus.Draft,
    action: RequestAction.Submit,
    to: RequestStatus.Submitted,
    activityCode: 'REQ_SUBMITTED',
    allowedRoles: ['requester', 'admin'],
  },
  {
    from: RequestStatus.Submitted,
    action: RequestAction.StartReview,
    to: RequestStatus.InReview,
    activityCode: 'REQ_REVIEW_STARTED',
    allowedRoles: ['reviewer', 'admin'],
  },
  {
    from: RequestStatus.InReview,
    action: RequestAction.Approve,
    to: RequestStatus.Approved,
    activityCode: 'REQ_APPROVED',
    allowedRoles: ['reviewer', 'admin'],
  },
  {
    from: RequestStatus.InReview,
    action: RequestAction.Reject,
    to: RequestStatus.Rejected,
    activityCode: 'REQ_REJECTED',
    allowedRoles: ['reviewer', 'admin'],
    guard: (ctx) =>
      ctx.reason?.trim() ? null : 'A rejection reason is required.',
  },
  {
    from: RequestStatus.Approved,
    action: RequestAction.Complete,
    to: RequestStatus.Completed,
    activityCode: 'REQ_COMPLETED',
    allowedRoles: ['reviewer', 'admin'],
  },
  {
    from: RequestStatus.Draft,
    action: RequestAction.Cancel,
    to: RequestStatus.Cancelled,
    activityCode: 'REQ_CANCELLED',
    allowedRoles: ['requester', 'admin'],
  },
];

export type TransitionResult =
  | { ok: true; nextStatus: RequestStatus; activityCode: string }
  | { ok: false; code: 'INVALID_TRANSITION' | 'FORBIDDEN_ROLE' | 'GUARD_FAILED'; message: string };

export function evaluateTransition(
  from: RequestStatus,
  action: RequestAction,
  ctx: TransitionContext
): TransitionResult {
  const rule = RULES.find((r) => r.from === from && r.action === action);
  if (!rule) {
    return {
      ok: false,
      code: 'INVALID_TRANSITION',
      message: `Cannot perform ${action} from status ${from}.`,
    };
  }
  if (!rule.allowedRoles.includes(ctx.actorRole)) {
    return {
      ok: false,
      code: 'FORBIDDEN_ROLE',
      message: `Role "${ctx.actorRole}" is not allowed to perform ${action}.`,
    };
  }
  const guardError = rule.guard?.(ctx);
  if (guardError) {
    return { ok: false, code: 'GUARD_FAILED', message: guardError };
  }
  return { ok: true, nextStatus: rule.to, activityCode: rule.activityCode };
}
```

## C# Equivalent Summary

In .NET, mirror the exact same table with `public static class RequestStatuses`, `public enum RequestAction`, a static `IReadOnlyDictionary<(string From, RequestAction Action), TransitionRule>`, and a pure `Evaluate(...)` method in `Shared/Workflow/`—making the full matrix trivially testable via `[Theory]` / `[InlineData]` in xUnit.
