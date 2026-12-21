---
name: dotnet-modular-monolith-vsa
description: Structure and incrementally migrate ASP.NET Core and Blazor applications into a Modular Monolith with Vertical Slice Architecture (Features/ and Shared/) backed by automated architecture boundary tests. Use when decomposing legacy N-tier services, breaking up god-controllers or god-pages, enforcing module isolation in .NET, or preventing DbContext leaks into Blazor UI components. Do not use for distributed microservices, Kubernetes orchestration, or frontend SPA state management.
license: MIT
compatibility: Designed for .NET 8/9/10 ASP.NET Core and Blazor projects; auditor script requires Node.js 20+.
metadata:
  author: aedriansagap
  version: "1.0.0"
  category: backend-architecture
---

# .NET Modular Monolith + Vertical Slice Architecture (VSA)

Evolve legacy N-tier or god-service .NET applications into cleanly isolated feature modules without pausing feature delivery for a risky rewrite.

## Core Architecture Rules

Enforce these four boundaries across every slice:

1. **Vertical Slices Own Their Workflow**: Group endpoints/pages, request/response DTOs, handlers, validators, and data access together under `Features/<Module>/<Action>/` instead of scattering files across `Controllers/`, `Services/`, and `Models/`.
2. **No Cross-Feature Direct Imports**: `Features/Billing/*` must never import internal types from `Features/Orders/*`. Cross-module contracts (events, shared interfaces, value objects) live exclusively in `Shared/`.
3. **No Data Access in UI Layers**: Razor/Blazor components (`.razor`, `.razor.cs`) and thin HTTP endpoints must never inject `DbContext` or execute raw `SqlCommand` calls directly—always route through slice handlers/queries.
4. **Incremental Strangler Migration**: Migrate one vertical slice per PR, leaving untouched legacy code compiling and passing tests at every commit.

## Step 1: Audit Existing Boundaries

Run the bundled zero-dependency boundary scanner against the target .NET repository:

```bash
node scripts/audit-dotnet-boundaries.mjs <path-to-dotnet-repo>
```

The script flags:
- `DbContext` injections or references inside `.razor` UI files.
- Raw `new SqlCommand(...)` instantiations outside approved `Data/` or `Infrastructure/` folders.
- Cross-module `using *.Features.<OtherModule>` coupling between sibling feature directories.

## Step 2: Slice & Migrate Incrementally

1. **Create `Shared/` primitives first** only when 2+ slices genuinely share them (data executor abstraction, workflow state definitions, shared UI modal/toast components).
2. **Carve one slice at a time** under `Features/<Module>/<UseCase>/`:
   - Keep each handler focused on a single command or query.
   - Move slice-specific DTOs and validation next to the handler.
   - Replace the legacy service method body with a thin delegation to the new slice until all callers are migrated, then delete the dead legacy wrapper.
3. **Read [references/slice-layout-and-boundaries.md](references/slice-layout-and-boundaries.md)** for the canonical directory tree, DI registration extensions (`Add<Module>Module()`), and strangler checklist.

## Step 3: Lock Boundaries with Automated Tests

Never rely on code review alone to keep boundaries intact. Add automated architecture tests under `tests/*.Tests/Architecture/` that run in `dotnet test` on every PR:

- Block `Features/<A>` from depending on `Features/<B>`.
- Block `.razor` UI code-behind from referencing `DbContext` or `Microsoft.Data.SqlClient`.
- Block handlers outside `Shared/Data` from instantiating raw `SqlCommand`.

Read [references/architecture-tests.md](references/architecture-tests.md) for copy-pasteable reflection-based xUnit architecture tests that work cross-platform on Linux CI runners without extra paid tooling.

## Verification Gate

1. `node scripts/audit-dotnet-boundaries.mjs <repo-root>` exits `0` (or shows zero new violations on touched modules).
2. `dotnet build --no-restore` and `dotnet test` pass with zero errors.
3. Every migrated slice has clear DI registration and zero orphaned legacy methods.
