# `IStoredProcedureExecutor` Reference Pattern

## Interface (`Shared/Data/IStoredProcedureExecutor.cs`)

```csharp
using System.Data;
using Microsoft.Data.SqlClient;

namespace MyApp.Shared.Data;

public interface IStoredProcedureExecutor
{
    Task<IReadOnlyList<T>> QueryAsync<T>(
        string procedureName,
        IEnumerable<SqlParameter> parameters,
        Func<IDataRecord, T> mapper,
        CancellationToken ct = default);

    Task<T?> QuerySingleOrDefaultAsync<T>(
        string procedureName,
        IEnumerable<SqlParameter> parameters,
        Func<IDataRecord, T> mapper,
        CancellationToken ct = default);

    Task<int> ExecuteNonQueryAsync(
        string procedureName,
        IEnumerable<SqlParameter> parameters,
        CancellationToken ct = default);

    Task<T?> ExecuteScalarAsync<T>(
        string procedureName,
        IEnumerable<SqlParameter> parameters,
        CancellationToken ct = default);
}
```

## Safe Parameter & Reader Helpers

Always convert C# `null` to `DBNull.Value` and specify explicit `SqlDbType` + sizes for string parameters to preserve SQL Server query plan caching:

```csharp
public static class SqlParam
{
    public static SqlParameter NVarChar(string name, string? value, int size) =>
        new(name, SqlDbType.NVarChar, size) { Value = (object?)value ?? DBNull.Value };

    public static SqlParameter Int(string name, int? value) =>
        new(name, SqlDbType.Int) { Value = (object?)value ?? DBNull.Value };

    public static SqlParameter Bit(string name, bool value) =>
        new(name, SqlDbType.Bit) { Value = value };

    public static SqlParameter OutputInt(string name) =>
        new(name, SqlDbType.Int) { Direction = ParameterDirection.Output };
}
```

## Pure Static Row Mappers (Testable Without SQL Server)

```csharp
internal static RequestSummaryDto MapSummary(IDataRecord row) => new(
    Id: row.GetInt32(row.GetOrdinal("RequestId")),
    Title: row.GetString(row.GetOrdinal("Title")),
    StatusCode: row.GetString(row.GetOrdinal("StatusCode")),
    AssignedTo: row.IsDBNull(row.GetOrdinal("AssignedTo"))
        ? null
        : row.GetString(row.GetOrdinal("AssignedTo"))
);
```

## Executor Reliability Checklist

- Set a bounded `CommandTimeout` (default `30` seconds; allow per-call override only for known batch reports).
- Never clone `SqlParameter` instances across retries—pass a factory or fresh parameter collection if wrapping with transient retry logic.
- Always dispose `SqlConnection`, `SqlCommand`, and `SqlDataReader` via `await using`.
- Log the procedure name and elapsed milliseconds on failure, **never** parameter values containing PII or credentials.
