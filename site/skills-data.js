/**
 * Verified skill catalog data for aedriansagap/agent-skills (v1.1.0).
 * Checked for parity with skills/ by scripts/validate-skills.test.mjs.
 */
export const REPO_SLUG = 'aedriansagap/agent-skills';
export const REPO_URL = 'https://github.com/aedriansagap/agent-skills';
export const MARKETPLACE_NAME = 'aedriansagap-skills';
export const RELEASE_VERSION = 'v1.1.0';

export const SKILLS = [
  {
    name: 'expo-android-apk-release',
    pack: 'mobile-ci',
    packLabel: 'Wave 1 · Mobile CI',
    category: 'mobile-ci',
    lines: 85,
    summary:
      'Build, sign, verify, and publish standalone Android APKs from GitHub Actions without EAS Build—fixing Gradle 9 foojay-resolver and Maven Central 429 failures.',
    description:
      'Build and publish standalone Android APKs for Expo and React Native apps via GitHub Actions without EAS Build. Covers Expo Prebuild, Gradle 9 foojay-resolver and Maven Central 429 mirror workarounds, optional PKCS12 keystore signing with apksigner verification, SHA-256 checksums, and Latest GitHub Releases. Use when setting up CI APK builds, fixing Gradle 9 or Maven Central 429 build failures, or automating Android GitHub Releases. Do not use for iOS App Store/TestFlight uploads or EAS Build pipelines.',
    compatibility:
      'Requires Node.js 20+, Expo SDK 52-56, GitHub Actions ubuntu-latest, Java 21.',
    highlights: [
      'Google Maven Central mirror rewrite prevents Cloudflare HTTP 429 runner failures',
      'Gradle 9 init script pins foojay-resolver-convention to 1.0.0',
      'PKCS12 secret-based signing + apksigner verify + SHA-256 checksums',
    ],
    refs: ['gradle9-maven-mirror.md', 'keystore-signing.md'],
    scripts: ['check-release-workflow.mjs'],
  },
  {
    name: 'react-native-offline-cache',
    pack: 'mobile-ci',
    packLabel: 'Wave 1 · Mobile Data',
    category: 'mobile-data',
    lines: 84,
    summary:
      'Offline-first TanStack Query v5 AsyncStorage persistence with privacy allowlists plus hardware-backed expo-secure-store token migration.',
    description:
      'Implement offline-first TanStack Query v5 persistence with AsyncStorage, privacy-safe query filtering, and hardware-backed expo-secure-store token storage with automatic migration in Expo and React Native apps. Use when adding offline support, persisting React Query caches across restarts, migrating auth tokens from AsyncStorage to SecureStore, or debugging lost cache on cold launch. Do not use for SQLite/WatermelonDB relational sync engines or Next.js SSR caching.',
    compatibility:
      'Requires React Native / Expo with @tanstack/react-query v5 and @react-native-async-storage/async-storage.',
    highlights: [
      'Enforces gcTime >= maxAge and networkMode: offlineFirst',
      'Testable shouldPersistQuery predicate keeps private user lists memory-only',
      'Silent one-time migration from legacy @-prefixed AsyncStorage tokens to SecureStore',
    ],
    refs: ['persistence-policy.md', 'secure-token-migration.md'],
    scripts: [],
  },
  {
    name: 'pr-ci-hardener',
    pack: 'mobile-ci',
    packLabel: 'Wave 1 · DevOps CI',
    category: 'devops-ci',
    lines: 58,
    summary:
      'Audits and hardens GitHub Actions workflows for least-privilege permissions, PR concurrency, timeouts, script-injection safety, and bash syntax.',
    description:
      'Audit and harden GitHub Actions CI/CD workflows for security, reliability, and speed. Enforces least-privilege permissions, PR concurrency cancellation, job timeouts, shell-injection prevention via env vars, bash syntax verification, and fast test/typecheck gates. Use when creating, reviewing, or hardening files under .github/workflows/. Do not use for GitLab CI, Jenkins, CircleCI, or application-level security audits.',
    compatibility: 'Requires Node.js 20+ and bash (for shell syntax validation).',
    highlights: [
      'Catches untrusted ${{ github.event.* }} shell interpolation in run: blocks',
      'Runs bash -n on every extracted shell step automatically',
      'Enforces explicit permissions, timeouts, and PR-only concurrency cancellation',
    ],
    refs: ['hardening-checklist.md'],
    scripts: ['audit-workflows.mjs'],
  },
  {
    name: 'monolith-screen-refactor',
    pack: 'mobile-ci',
    packLabel: 'Wave 1 · Refactoring',
    category: 'refactoring',
    lines: 81,
    summary:
      'Decomposes 1,000+ line React and React Native screens into focused components with key={id} state resets and async RNTL v14 + TypeScript 6 tests.',
    description:
      'Systematically decompose 1,000+ line React and React Native monolith screens into focused, cohesive subcomponents without breaking navigation, state resets, or animations, and lock behavior in with React Native Testing Library (RNTL v14) or RTL tests. Use when refactoring oversized screens, splitting multi-tab views, or adding unit/component tests after decomposition. Do not use for greenfield UI design or backend/API refactoring.',
    compatibility:
      'Designed for React 18/19 and React Native / Expo with TypeScript and Jest.',
    highlights: [
      'Coordinator vs. view-slice ownership boundaries without prop-drilling',
      'Uses key={entityId} instead of fragile cascading reset useEffects',
      'Covers async RNTL v14 APIs, TS 6 explicit types: ["jest"], and jest.mock hoisting',
    ],
    refs: ['decomposition-playbook.md', 'rntl-v14-testing.md'],
    scripts: [],
  },
  {
    name: 'skill-auditor-validator',
    pack: 'mobile-ci',
    packLabel: 'Wave 1 · Tooling',
    category: 'tooling',
    lines: 51,
    summary:
      'Validates and scores any SKILL.md package against the agentskills.io spec, progressive disclosure budgets, broken relative links, and script syntax.',
    description:
      'Audit, score, and validate Agent Skills (SKILL.md packages) against the official agentskills.io specification, progressive disclosure guidelines, routing-rule description quality, relative link integrity, and script syntax. Use when creating a new skill, reviewing a skill PR, preparing a skills repository for skills.sh or Claude Code marketplaces, or diagnosing why an agent fails to trigger a skill. Do not use for linting application source code or validating MCP server JSON schemas.',
    compatibility: 'Requires Node.js 20+. Zero external npm dependencies.',
    highlights: [
      'Validates frontmatter schema, naming rules, and parent folder parity',
      'Verifies all relative Markdown links stay inside the skill root and exist',
      'Runs node --check on every bundled .js / .mjs script',
    ],
    refs: ['quality-rubric.md'],
    scripts: ['validate-skill.mjs'],
  },
  {
    name: 'dotnet-modular-monolith-vsa',
    pack: 'backend-reliability',
    packLabel: 'Wave 2 · Backend VSA',
    category: 'backend-architecture',
    lines: 62,
    summary:
      'Structures and incrementally migrates ASP.NET Core & Blazor apps into isolated Features/ and Shared/ slices with automated boundary audits.',
    description:
      'Structure and incrementally migrate ASP.NET Core and Blazor applications into a Modular Monolith with Vertical Slice Architecture (Features/ and Shared/) backed by automated architecture boundary tests. Use when decomposing legacy N-tier services, breaking up god-controllers or god-pages, enforcing module isolation in .NET, or preventing DbContext leaks into Blazor UI components. Do not use for distributed microservices, Kubernetes orchestration, or frontend SPA state management.',
    compatibility:
      'Designed for .NET 8/9/10 ASP.NET Core and Blazor projects; auditor script requires Node.js 20+.',
    highlights: [
      'Blocks DbContext injections in .razor UI files and raw SqlCommand leaks',
      'Detects cross-feature using *.Features.<OtherModule> imports automatically',
      'Includes cross-platform xUnit reflection boundary tests for Linux CI',
    ],
    refs: ['slice-layout-and-boundaries.md', 'architecture-tests.md'],
    scripts: ['audit-dotnet-boundaries.mjs'],
  },
  {
    name: 'stored-proc-cqrs-lite',
    pack: 'backend-reliability',
    packLabel: 'Wave 2 · Database',
    category: 'database-backend',
    lines: 56,
    summary:
      'Eliminates scattered raw SqlCommand boilerplate via a typed IStoredProcedureExecutor, safe parameter builders, and static SQL contract tests.',
    description:
      'Implement clean, SQL-injection-safe Stored-Procedure-First data access and CQRS-lite separation in .NET and relational database apps using a centralized IStoredProcedureExecutor, explicit parameter binding, and SQL contract tests. Use when eliminating scattered raw SqlCommand boilerplate, calling SQL Server or PostgreSQL stored procedures safely, or verifying C# callers match SQL parameter signatures. Do not use for NoSQL document stores or EF Core code-first migrations.',
    compatibility:
      'Designed for .NET 8/9/10 with Microsoft.Data.SqlClient or Dapper and SQL Server / PostgreSQL.',
    highlights: [
      'Single mockable IStoredProcedureExecutor with CancellationToken end-to-end',
      'Typed SqlParam builders normalizing null to DBNull.Value cleanly',
      'Static .sql header contract tests catch renamed @Parameters without live SQL Server',
    ],
    refs: ['executor-pattern.md', 'sql-contract-testing.md'],
    scripts: [],
  },
  {
    name: 'workflow-state-machine-guard',
    pack: 'backend-reliability',
    packLabel: 'Wave 2 · Domain',
    category: 'domain-modeling',
    lines: 55,
    summary:
      'Replaces scattered status magic strings with a deny-by-default transition matrix, actor role guards, optimistic DB concurrency, and audit codes.',
    description:
      'Replace scattered status magic strings with a centralized, deterministic workflow state machine, explicit transition matrix, role guards, and immutable audit trail contracts. Use when auditing or refactoring ticket, order, approval, or request statuses, fixing invalid state transitions, or preventing silent status drift across backend and UI code. Do not use for UI animation state machines (XState UI widgets) or distributed Temporal/Durable Functions orchestration.',
    compatibility: 'Language-agnostic domain pattern with TypeScript and C# templates.',
    highlights: [
      'Deny-by-default transition table rejects unauthorized or impossible state jumps',
      'Pairs every state write with structured audit activity codes',
      'Handles legacy DB status aliases and optimistic SQL concurrency cleanly',
    ],
    refs: ['transition-table-pattern.md', 'migration-from-magic-strings.md'],
    scripts: [],
  },
  {
    name: 'api-latency-contract-gate',
    pack: 'backend-reliability',
    packLabel: 'Wave 2 · Perf CI',
    category: 'performance-ci',
    lines: 71,
    summary:
      'Zero-Docker CI latency (p50/p95/p99) and JSON contract regression gate with dot-path field checks and GitHub Actions Step Summary reports.',
    description:
      'Add a zero-Docker CI latency and API contract regression gate that measures p50/p95/p99 endpoint latency budgets, validates HTTP status codes and required JSON fields, and fails pull requests on regressions. Use when setting up API smoke/performance gates in GitHub Actions, benchmarking REST endpoints locally, or enforcing JSON response contracts in CI. Do not use for distributed load testing at 10k+ RPS (use k6/Locust) or browser Core Web Vitals profiling.',
    compatibility:
      'Requires Node.js 20+ (uses built-in fetch and performance.now; zero external dependencies).',
    highlights: [
      'Warm-up requests excluded from nearest-rank p50/p95/p99 latency calculation',
      'Dot-notation requiredFields verification catches silent JSON contract breaks',
      'Appends Markdown pass/fail table directly to $GITHUB_STEP_SUMMARY',
    ],
    refs: ['budget-and-contract-config.md', 'github-pr-gate.md'],
    scripts: ['run-contract-gate.mjs'],
  },
  {
    name: 'resilient-api-client',
    pack: 'backend-reliability',
    packLabel: 'Wave 2 · API Client',
    category: 'api-engineering',
    lines: 49,
    summary:
      'Typed TypeScript fetch wrappers with AbortSignal cancellation across retries, HTTP 429 Retry-After jittered backoff, safe 204 decoding, and ApiError flags.',
    description:
      'Build resilient, typed TypeScript HTTP/REST API clients with AbortSignal cancellation, HTTP 429 Retry-After exponential backoff, bounded timeouts, and structured domain error classes (isAuthError, isRateLimited, isNetworkError). Use when creating or hardening fetch wrappers, fixing flaky rate-limited API calls, preventing setState-after-unmount races, or designing UI-friendly API error handling. Do not use for GraphQL Apollo/Relay caches or WebSocket streaming clients.',
    compatibility:
      'Works in Node.js 20+, browsers, and React Native / Expo using standard Fetch and AbortController APIs.',
    highlights: [
      'Abortable sleep(ms, signal) prevents leaked timers on component unmount',
      'Parses both numeric seconds and HTTP-date Retry-After headers safely',
      'Never retries 400/401/403/404 and handles empty 204 bodies without JSON errors',
    ],
    refs: ['retry-and-abort-patterns.md', 'typed-error-hierarchy.md'],
    scripts: [],
  },
];
