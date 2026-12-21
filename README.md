<div align="center">

# Agent Skills (`aedriansagap/agent-skills`)

**Production-grade, battle-tested AI Agent Skills built to the open [Agent Skills (`agentskills.io`)](https://agentskills.io) standard.**

[![Agent Skills Spec](https://img.shields.io/badge/Spec-agentskills.io-111827?style=flat-square)](https://agentskills.io/specification)
[![Live Landing Page](https://img.shields.io/badge/Catalog%20Site-GitHub%20Pages-C53E1B?style=flat-square)](https://aedriansagap.github.io/agent-skills/)
[![Validate Skills CI](https://img.shields.io/github/actions/workflow/status/aedriansagap/agent-skills/validate-skills.yml?style=flat-square&label=Spec%20CI)](https://github.com/aedriansagap/agent-skills/actions/workflows/validate-skills.yml)
[![Skills Count](https://img.shields.io/badge/Skills-10%20Production-6366F1?style=flat-square)](#skill-catalog)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)](LICENSE)

**[Explore the Interactive Catalog Site →](https://aedriansagap.github.io/agent-skills/)**

Works with **Antigravity**, **Claude Code**, **OpenAI Codex**, **Cursor**, **Gemini CLI**, **GitHub Copilot**, and 70+ agents via `npx skills`.

</div>

---

## Why These Skills?

Most public skill dumps are vague prose wrappers around obvious advice. Every skill in this repository is distilled from **real production debugging and shipping workflows** and built for progressive disclosure:

- **Routing-grade frontmatter**: Explicit triggers (*"Use when..."*) and negative boundaries (*"Do not use for..."*) so agents load the right skill without polluting context.
- **Compact `SKILL.md` + on-demand `references/`**: Every core instruction file stays concise (under 150 lines) with deep technical specs offloaded one level deep.
- **Zero-dependency executable `scripts/`**: 5 deterministic Node.js 20+ CLI tools (`check-release-workflow.mjs`, `audit-workflows.mjs`, `validate-skill.mjs`, `audit-dotnet-boundaries.mjs`, `run-contract-gate.mjs`) that catch real errors instead of relying on LLM guesswork.
- **CI-verified**: Every push validates all 10 `SKILL.md` packages, relative links, `.claude-plugin/marketplace.json`, and script unit tests automatically.

---

## Quick Install

### Universal Installer (`skills.sh` — 70+ Agents)

```bash
# Interactive install (choose skills & target agents)
npx skills add aedriansagap/agent-skills

# Install a specific skill directly
npx skills add aedriansagap/agent-skills --skill api-latency-contract-gate
```

### Claude Code Plugin Marketplace

```text
/plugin marketplace add aedriansagap/agent-skills

# Install all 10 skills at once
/plugin install full-stack-pack@aedriansagap-skills

# Or install a focused bundle
/plugin install mobile-ci-pack@aedriansagap-skills
/plugin install backend-reliability-pack@aedriansagap-skills

# Or install any individual skill plugin
/plugin install dotnet-modular-monolith-vsa@aedriansagap-skills
```

### Gemini CLI

```bash
gemini skills install https://github.com/aedriansagap/agent-skills
```

### Antigravity / Codex / Manual Project Install

Copy any folder from `skills/<skill-name>/` into your project's `.agents/skills/` directory (or global `~/.agents/skills/` / `~/.gemini/config/skills/`).

---

## Skill Catalog

### Wave 1 — Mobile & CI Pack (`mobile-ci-pack`)

| Skill | Category | What It Solves | Includes |
| :--- | :--- | :--- | :--- |
| [`expo-android-apk-release`](skills/expo-android-apk-release/SKILL.md) | Mobile CI | Zero-EAS GitHub Actions Android APK builds, Gradle 9 `foojay-resolver` & Maven Central 429 mirror fixes, PKCS12 keystore signing + `apksigner verify`, and **Latest** GitHub Releases. | 2 references, [`check-release-workflow.mjs`](skills/expo-android-apk-release/scripts/check-release-workflow.mjs) |
| [`react-native-offline-cache`](skills/react-native-offline-cache/SKILL.md) | Mobile Data | Offline-first TanStack Query v5 `AsyncStorage` persistence (`gcTime >= maxAge`, privacy-safe `shouldPersistQuery`) + `expo-secure-store` token storage & silent legacy migration. | 2 references |
| [`pr-ci-hardener`](skills/pr-ci-hardener/SKILL.md) | DevOps CI | Audits & hardens `.github/workflows/*.yml` for least-privilege permissions, smart PR concurrency, job timeouts, script-injection safety, and `bash -n` syntax checks. | 1 reference, [`audit-workflows.mjs`](skills/pr-ci-hardener/scripts/audit-workflows.mjs) |
| [`monolith-screen-refactor`](skills/monolith-screen-refactor/SKILL.md) | Refactoring | Breaks 1,000+ line React / React Native god-screens into modular domain tabs/cards with `key={id}` state resets and async RNTL v14 + TypeScript 6 tests. | 2 references |
| [`skill-auditor-validator`](skills/skill-auditor-validator/SKILL.md) | Tooling | Validates and scores any `SKILL.md` package against `agentskills.io` rules, progressive disclosure budgets, broken relative links, and script syntax. | 1 reference, [`validate-skill.mjs`](skills/skill-auditor-validator/scripts/validate-skill.mjs) |

### Wave 2 — Backend Architecture & API Reliability Pack (`backend-reliability-pack`)

| Skill | Category | What It Solves | Includes |
| :--- | :--- | :--- | :--- |
| [`dotnet-modular-monolith-vsa`](skills/dotnet-modular-monolith-vsa/SKILL.md) | Backend Architecture | Structures and incrementally migrates ASP.NET Core / Blazor apps into isolated `Features/` and `Shared/` slices backed by automated architecture tests. | 2 references, [`audit-dotnet-boundaries.mjs`](skills/dotnet-modular-monolith-vsa/scripts/audit-dotnet-boundaries.mjs) |
| [`stored-proc-cqrs-lite`](skills/stored-proc-cqrs-lite/SKILL.md) | Database Backend | Eliminates scattered raw `SqlCommand` boilerplate via a typed `IStoredProcedureExecutor`, safe parameter builders, and static SQL contract tests. | 2 references |
| [`workflow-state-machine-guard`](skills/workflow-state-machine-guard/SKILL.md) | Domain Modeling | Replaces scattered status magic strings with a deny-by-default transition matrix, actor role guards, optimistic DB concurrency, and audit activity codes. | 2 references |
| [`api-latency-contract-gate`](skills/api-latency-contract-gate/SKILL.md) | Performance CI | Zero-Docker CI latency (`p50`/`p95`/`p99`) & JSON contract regression gate with dot-path assertions and GitHub Step Summary Markdown reports. | 2 references, [`run-contract-gate.mjs`](skills/api-latency-contract-gate/scripts/run-contract-gate.mjs) |
| [`resilient-api-client`](skills/resilient-api-client/SKILL.md) | API Engineering | Typed TypeScript `fetch` wrappers with `AbortSignal` cancellation across retries, `429 Retry-After` jittered backoff, safe `204` handling, and structured `ApiError` flags. | 2 references |

---

## Repository Structure

```text
agent-skills/
├── .claude-plugin/marketplace.json           # Claude Code marketplace catalog (10 skills + 3 pack bundles)
├── .github/workflows/validate-skills.yml     # Automated spec & script test CI
├── docs/
│   ├── AUTHORING.md                          # Guide for creating new skills
│   └── DISTRIBUTION_AND_MONETIZATION.md      # Publishing & Open-Core Pro playbook
├── scripts/
│   ├── validate-skills.mjs                   # Repo-wide spec, catalog & CI validator
│   └── validate-skills.test.mjs              # Node built-in unit & integration tests
└── skills/
    ├── expo-android-apk-release/
    ├── react-native-offline-cache/
    ├── pr-ci-hardener/
    ├── monolith-screen-refactor/
    ├── skill-auditor-validator/
    ├── dotnet-modular-monolith-vsa/
    ├── stored-proc-cqrs-lite/
    ├── workflow-state-machine-guard/
    ├── api-latency-contract-gate/
    └── resilient-api-client/
```

---

## Local Validation & Testing

Requires **Node.js 20+** with zero `npm install` needed:

```bash
npm run validate   # Validates all 10 skills, relative links, marketplace.json & repo CI
npm test           # Runs Node built-in unit & live HTTP integration tests for all scripts
```

---

## Open-Core Model & Upcoming Pro Packs

Every skill in this public repository is free and **MIT-licensed** forever.

To fund ongoing maintenance and deeper domain packs, upcoming specialized bundles (such as Enterprise .NET + SQL Migration Suites, Advanced Mobile Release Automation, and Multi-Agent CI Guardrail Kits) are planned under an **Open-Core** model alongside direct distribution guides in [docs/DISTRIBUTION_AND_MONETIZATION.md](docs/DISTRIBUTION_AND_MONETIZATION.md).

Have a painful engineering workflow you want turned into a skill? Open a [Skill Request](.github/ISSUE_TEMPLATE/skill-request.md)!

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/AUTHORING.md](docs/AUTHORING.md) before opening a pull request.

## License

MIT — see [LICENSE](LICENSE).
