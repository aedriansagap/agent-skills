# Static SQL Stored Procedure Contract Tests

When stored procedures live as versioned `.sql` scripts in `database/procedures/`, you can catch renamed procedures, dropped parameters, and mismatched `@Param` names in milliseconds during `dotnet test`—without spinning up a SQL Server container.

## 1. Centralize Procedure Contracts in Code

Keep every stored procedure name and required parameter set declared as constants next to the slice or in a central catalog:

```csharp
public sealed record StoredProcContract(string Name, IReadOnlyList<string> Parameters);

public static class RequestProcs
{
    public static readonly StoredProcContract CreateRequest = new(
        "dbo.usp_Requests_Create",
        ["@Title", "@RequestedBy", "@Priority", "@CreatedId"]);
}
```

## 2. Parse `.sql` Procedure Signatures in xUnit

```csharp
using System.Text.RegularExpressions;
using Xunit;

namespace MyApp.Tests.Contracts;

public sealed class StoredProcContractTests
{
    private static readonly Regex HeaderRegex = new(
        @"CREATE\s+(?:OR\s+ALTER\s+)?PROC(?:EDURE)?\s+(?:\[?\w+\]?\.)?\[?(?<name>\w+)\]?(?<params>[\s\S]*?)\bAS\b",
        RegexOptions.IgnoreCase | RegexOptions.Compiled);

    private static readonly Regex ParamRegex = new(
        @"(?<param>@[A-Za-z0-9_]+)\s+[A-Za-z]",
        RegexOptions.Compiled);

    [Fact]
    public void DeclaredContracts_MatchCheckedInSqlScripts()
    {
        var sqlRoot = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../database/procedures"));
        var sqlMap = new Dictionary<string, HashSet<string>>(StringComparer.OrdinalIgnoreCase);

        foreach (var file in Directory.EnumerateFiles(sqlRoot, "*.sql", SearchOption.AllDirectories))
        {
            var text = File.ReadAllText(file);
            var match = HeaderRegex.Match(text);
            if (!match.Success) continue;

            var procName = match.Groups["name"].Value;
            var declaredParams = ParamRegex.Matches(match.Groups["params"].Value)
                .Select(m => m.Groups["param"].Value)
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            sqlMap[procName] = declaredParams;
        }

        var shortName = RequestProcs.CreateRequest.Name.Split('.').Last().Trim('[', ']');
        Assert.True(sqlMap.ContainsKey(shortName), $"Missing SQL script for procedure {shortName}");

        foreach (var param in RequestProcs.CreateRequest.Parameters)
        {
            Assert.Contains(param, sqlMap[shortName]);
        }
    }
}
```

## What This Catches Before Production

- Typos between C# `@ParamName` and SQL `@ParameterName`.
- A DBA adding a required parameter without default value or removing an obsolete parameter.
- Calling a renamed or deleted stored procedure that compiles fine in C# but crashes at runtime.
