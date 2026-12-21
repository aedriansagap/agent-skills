---
name: stored-proc-cqrs-lite
description: Implement clean, SQL-injection-safe Stored-Procedure-First data access and CQRS-lite separation in .NET and relational database apps using a centralized IStoredProcedureExecutor, explicit parameter binding, and SQL contract tests. Use when eliminating scattered raw SqlCommand boilerplate, calling SQL Server or PostgreSQL stored procedures safely, or verifying C# callers match SQL parameter signatures. Do not use for NoSQL document stores or EF Core code-first migrations.
license: MIT
compatibility: Designed for .NET 8/9/10 with Microsoft.Data.SqlClient or Dapper and SQL Server / PostgreSQL.
metadata:
  author: aedriansagap
  version: "1.0.0"
  category: database-backend
---

# Stored-Procedure-First CQRS-Lite

Eliminate repetitive `SqlConnection` / `SqlCommand` boilerplate and SQL parameter drift by routing every stored procedure call through a single typed executor with clear Command vs. Query boundaries.

## Core Design Principles

1. **Single Data Execution Gateway (`IStoredProcedureExecutor`)**: Never scatter `new SqlConnection`, `new SqlCommand`, `CommandType.StoredProcedure`, and manual `OpenAsync()` calls across handlers. Centralize connection lifecycle, timeouts, telemetry, and error context in `Shared/Data/`.
2. **Strict Parameterization**: Never concatenate user input into SQL text or dynamic `EXEC` strings. Every parameter must be bound explicitly via typed parameter arrays/objects with `DBNull.Value` normalization.
3. **CQRS-Lite Split**:
   - **Queries** (`QueryListAsync<T>`, `QuerySingleOrDefaultAsync<T>`, `ExecuteScalarAsync<T>`): Pure reads, side-effect free, mapped into lean read DTOs.
   - **Commands** (`ExecuteNonQueryAsync`, `ExecuteWithOutputAsync`): State mutations that return affected rows, created IDs, or structured status codes—and execute inside explicit transactions when spanning multiple statements.
4. **SQL Contract Tests**: Validate in CI that every stored procedure name and `@Parameter` passed from C# exists in the checked-in SQL schema/scripts directory.

## Implementation Sequence

### 1. Define `IStoredProcedureExecutor` in `Shared/Data/`

Expose a minimal, mockable interface covering the 4 real call shapes:
- `QueryAsync<T>(string procName, IEnumerable<SqlParameter> parameters, Func<IDataRecord, T> map, CancellationToken ct)`
- `QuerySingleOrDefaultAsync<T>(...)`
- `ExecuteNonQueryAsync(string procName, IEnumerable<SqlParameter> parameters, CancellationToken ct)`
- `ExecuteScalarAsync<T>(string procName, IEnumerable<SqlParameter> parameters, CancellationToken ct)`

Read [references/executor-pattern.md](references/executor-pattern.md) for the complete implementation, safe `SqlParam` builder helper, and multi-step transaction pattern.

### 2. Migrate Legacy `SqlCommand` Call Sites Safely

For each legacy method:
1. Capture the exact stored procedure name, parameter names, SQL types, direction (`Input` vs `Output`), and nullability.
2. Replace `SqlConnection`/`SqlCommand` plumbing with an injected `IStoredProcedureExecutor`.
3. Keep the read mapper as a pure `static` method (`MapRow(IDataRecord r)`) so it can be unit-tested without a live database.
4. Ensure `CancellationToken` flows end-to-end from HTTP/Blazor request to `ExecuteReaderAsync(ct)`.

### 3. Add Static SQL Contract Tests

Most production stored-procedure outages come from silent mismatches (`@UserId` in C# vs `@UserID` or dropped parameter in SQL). Add fast contract tests that parse checked-in `.sql` procedure headers and verify every C# caller's procedure name and parameter list matches.

Read [references/sql-contract-testing.md](references/sql-contract-testing.md) for the ready-to-use SQL contract test pattern.

## Verification Gate

1. Zero raw `new SqlCommand` calls remain outside `Shared/Data/`.
2. Every handler passes `CancellationToken` through to `IStoredProcedureExecutor`.
3. Unit tests cover row mapping edge cases (`DBNull.Value`, nullable columns) and SQL contract tests pass on Linux CI without requiring a live SQL Server instance.
