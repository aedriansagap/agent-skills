---
name: workflow-state-machine-guard
description: Replace scattered status magic strings with a centralized, deterministic workflow state machine, explicit transition matrix, role guards, and immutable audit trail contracts. Use when auditing or refactoring ticket, order, approval, or request statuses, fixing invalid state transitions, or preventing silent status drift across backend and UI code. Do not use for UI animation state machines (XState UI widgets) or distributed Temporal/Durable Functions orchestration.
license: MIT
metadata:
  author: aedriansagap
  version: "1.0.0"
  category: domain-modeling
---

# Workflow State Machine Guard

Eliminate fragile status string comparisons (`status === "Approved"`, `status == "IN_PROGRESS"`) by centralizing all states, allowed transitions, actor permissions, and audit activity codes into a single domain module.

## Non-Negotiable Invariants

1. **Single Source of Truth**: Every status code, decision action, and audit activity string is declared once in `Shared/Workflow/` (or `src/domain/workflow/`). Zero raw status literals elsewhere in handlers, controllers, SQL builders, or UI filters.
2. **Deny-by-Default Transition Table**: Any `(fromState, action) -> toState` pair not explicitly listed in the transition matrix MUST be rejected with a typed domain error—never silently overwritten in the database.
3. **Transition + Audit Atomicity**: Every state mutation emits a corresponding structured audit log entry (`fromState`, `toState`, `action`, `actorId`, `timestamp`, `reason`) inside the same transaction.
4. **Terminal States Are Final**: Terminal states (`Completed`, `Cancelled`, `Archived`) have zero outgoing transitions unless an explicit, privileged `Reopen` action is modeled and audited.

## Step-by-Step Implementation

### 1. Inventory All Status & Action Literals

Search the codebase (`rg`) for existing status column assignments, UI badge switches, and SQL `WHERE Status = '...'` filters. Build an exact inventory of:
- Canonical state codes (including legacy aliases that exist in historical DB rows).
- Triggering actions / decisions (`Submit`, `Approve`, `Reject`, `RequestChanges`, `Cancel`).
- Required actor roles and preconditions (e.g., `Reject` requires a non-empty `reason`).

### 2. Build the Centralized Transition Engine

Create a pure, side-effect-free workflow module containing:
- `WorkflowStatus` (enum or `as const` union — never bare strings)
- `WorkflowAction` (explicit user/system intents)
- `TransitionRule` (`from`, `action`, `to`, `allowedRoles`, optional `guard(context)`)
- `evaluateTransition(currentStatus, action, context)` returning `{ ok: true, nextStatus, activityCode } | { ok: false, error }`

Read [references/transition-table-pattern.md](references/transition-table-pattern.md) for copy-pasteable TypeScript and C# transition engine templates.

### 3. Migrate Callers Safely (No Big-Bang Breakage)

1. Introduce the centralized constants and `evaluateTransition()` module first.
2. Add exhaustive unit tests covering **every valid edge** AND **every forbidden jump** (e.g., `Draft -> Completed`, `Cancelled -> Approved`, missing rejection reason, unauthorized role).
3. Replace scattered status checks one handler/screen at a time, routing every write through `evaluateTransition()` before persisting.
4. Add a CI grep/architecture test blocking raw status string literals outside `Workflow/` and migrations.

Read [references/migration-from-magic-strings.md](references/migration-from-magic-strings.md) for handling legacy database aliases and UI display labels cleanly.

## Verification Gate

1. Every state transition test passes (all allowed edges, forbidden jumps, guard failures, and terminal states).
2. Zero raw status literals remain in modified handlers/screens outside the centralized workflow module.
3. Every state write records an audit activity code paired with the transition.
