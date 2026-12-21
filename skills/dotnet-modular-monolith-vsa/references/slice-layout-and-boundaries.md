# Vertical Slice Directory Layout & Strangler Migration

## Canonical Modular Monolith Layout

```text
src/MyApp/
├── Program.cs                        # Composition root calling Add*Module() extensions
├── Shared/
│   ├── Data/                         # IStoredProcedureExecutor, connection factory, base repositories
│   ├── Workflow/                     # Shared status codes, transition rules, audit contracts
│   ├── Contracts/                    # Cross-module DTOs / domain events
│   └── Components/                   # Reusable UI primitives (Modal, ConfirmDialog, Toast, Dropzone)
└── Features/
    ├── Requests/
    │   ├── RequestsModule.cs         # IServiceCollection.AddRequestsModule()
    │   ├── CreateRequest/
    │   │   ├── CreateRequestCommand.cs
    │   │   ├── CreateRequestHandler.cs
    │   │   └── CreateRequestValidator.cs
    │   ├── GetRequestDetails/
    │   │   ├── GetRequestDetailsQuery.cs
    │   │   └── GetRequestDetailsHandler.cs
    │   └── Pages/
    │       └── RequestDetails.razor
    └── Approvals/
        ├── ApprovalsModule.cs
        └── ApproveRequest/
            ├── ApproveRequestCommand.cs
            └── ApproveRequestHandler.cs
```

## Module Dependency Rules

```text
  Features/Requests  ──▶  Shared/  ◀──  Features/Approvals
         │                                     │
         └────────── FORBIDDEN ────────────────┘
```

- **Allowed**: Any `Features/<Module>` may depend on `Shared/*`.
- **Forbidden**: `Features/<ModuleA>` importing `Features/<ModuleB>` directly.
- **Forbidden**: `Shared/*` importing any `Features/*` namespace (prevents circular dependency drift).
- **Forbidden**: UI components (`.razor`) importing `EntityFrameworkCore` or `Microsoft.Data.SqlClient`.

## Module DI Registration Pattern

Keep `Program.cs` clean by giving each module one registration extension:

```csharp
namespace MyApp.Features.Requests;

public static class RequestsModule
{
    public static IServiceCollection AddRequestsModule(this IServiceCollection services)
    {
        services.AddScoped<CreateRequestHandler>();
        services.AddScoped<GetRequestDetailsHandler>();
        return services;
    }
}
```

## Safe Strangler Migration Sequence

1. **Inventory callers** of one method on the legacy god-service (e.g., `LegacyService.ApproveAsync`).
2. **Create the new slice** (`Features/Approvals/ApproveRequest/ApproveRequestHandler.cs`) with unit tests.
3. **Delegate** from `LegacyService.ApproveAsync` to `ApproveRequestHandler.HandleAsync` so existing callers keep working immediately.
4. **Switch UI/endpoint callers** to inject the slice handler directly.
5. **Delete the dead legacy wrapper** once zero references remain, and verify `dotnet test` passes.
