# Automated .NET Architecture Boundary Tests

Add lightweight reflection-based xUnit tests under `tests/MyApp.Tests/Architecture/BoundaryTests.cs`. These require zero third-party packages and run cleanly on Linux CI runners (`dotnet test`).

## 1. Prevent Cross-Feature Coupling

```csharp
using System.Reflection;
using Xunit;

namespace MyApp.Tests.Architecture;

public sealed class BoundaryTests
{
    private static readonly Assembly AppAssembly = typeof(MyApp.Program).Assembly;

    [Fact]
    public void Features_ShouldNotDependOnSiblingFeatureInternals()
    {
        var featureTypes = AppAssembly.GetTypes()
            .Where(t => t.Namespace?.Contains(".Features.") == true)
            .ToList();

        var violations = new List<string>();

        foreach (var type in featureTypes)
        {
            var ownModule = ExtractModuleName(type.Namespace!);
            var referencedTypes = type
                .GetConstructors(BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance)
                .SelectMany(c => c.GetParameters().Select(p => p.ParameterType))
                .Concat(type.GetFields(BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance)
                    .Select(f => f.FieldType));

            foreach (var dep in referencedTypes)
            {
                if (dep.Namespace?.Contains(".Features.") != true) continue;
                var depModule = ExtractModuleName(dep.Namespace);
                if (!string.Equals(ownModule, depModule, StringComparison.Ordinal))
                {
                    violations.Add($"{type.FullName} depends on sibling module {dep.FullName}");
                }
            }
        }

        Assert.Empty(violations);
    }

    [Fact]
    public void Shared_ShouldNotDependOnFeatures()
    {
        var sharedTypes = AppAssembly.GetTypes()
            .Where(t => t.Namespace?.Contains(".Shared.") == true);

        var violations = new List<string>();

        foreach (var type in sharedTypes)
        {
            var deps = type.GetConstructors()
                .SelectMany(c => c.GetParameters().Select(p => p.ParameterType));
            foreach (var dep in deps)
            {
                if (dep.Namespace?.Contains(".Features.") == true)
                {
                    violations.Add($"{type.FullName} in Shared depends on {dep.FullName}");
                }
            }
        }

        Assert.Empty(violations);
    }

    private static string ExtractModuleName(string ns)
    {
        var marker = ".Features.";
        var idx = ns.IndexOf(marker, StringComparison.Ordinal);
        var rest = ns[(idx + marker.Length)..];
        var dot = rest.IndexOf('.');
        return dot >= 0 ? rest[..dot] : rest;
    }
}
```

## 2. Guard Against `DbContext` in Blazor `.razor` Files

Combine compiled-assembly checks with a fast source-file scan test so `@inject AppDbContext` directives in `.razor` markup are caught before merge:

```csharp
[Fact]
public void RazorPages_ShouldNotInjectDbContext()
{
    var srcRoot = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../src"));
    var razorFiles = Directory.EnumerateFiles(srcRoot, "*.razor", SearchOption.AllDirectories);

    var violations = razorFiles
        .Where(file => File.ReadAllText(file).Contains("DbContext", StringComparison.Ordinal))
        .Select(file => Path.GetRelativePath(srcRoot, file))
        .ToList();

    Assert.Empty(violations);
}
```
