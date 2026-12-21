# Agent Skill Quality Rubric

Use this rubric to review any `SKILL.md` beyond basic schema checks.

## 1. Frontmatter `description` (Highest Leverage)

Agents decide whether to open a skill based **solely** on `name` and `description`.

| Weak Description | Strong Routing Description |
| :--- | :--- |
| `Helps with React Native testing.` | `Write and debug React Native component tests with Jest and RNTL v14. Use when creating test files, fixing async render/fireEvent warnings, or mocking Expo modules. Do not use for Detox/Maestro E2E tests.` |
| `CI workflow helper.` | `Audit and harden GitHub Actions workflows for least-privilege permissions, PR concurrency, timeouts, and shell injection safety. Use when creating or reviewing .github/workflows/*.yml. Do not use for GitLab CI or Jenkins.` |

Checklist:
- Includes concrete domain keywords users actually type.
- Includes explicit positive triggers (`Use when...`).
- Includes explicit negative boundaries (`Do not use for...`) to prevent false activations.
- Stays concise (150–450 characters is the sweet spot; hard cap is 1,024 characters).

## 2. Progressive Disclosure Budget

- **Metadata**: ~100 tokens (loaded at startup for every skill).
- **`SKILL.md` body**: Keep under 500 lines (ideal: **100–220 lines**). Keep only the core mental model, decision rules, step-by-step sequence, top pitfalls, and verification gate.
- **`references/*.md`**: Move long code templates, multi-page API tables, and platform-specific workarounds into focused reference files linked **one level deep** from `SKILL.md` (avoid `references/a.md -> references/b.md -> references/c.md` chains).

## 3. Executable `scripts/` Hygiene

- Prefer zero-dependency scripts (Node.js 20+ built-ins or Python 3 stdlib) so consumers never need a separate `npm install` or `pip install` inside a skill folder.
- Return standard exit codes (`0` pass, `1` failure) and crisp, machine-readable or line-prefixed logs (`[PASS]`, `[WARN]`, `[FAIL]`).
- Never hardcode absolute paths or machine-local home directories.

## 4. Marketplace & Multi-Agent Compatibility

- Place skills in a flat `skills/<skill-name>/SKILL.md` layout (works natively with `npx skills add <owner>/<repo>`, Gemini CLI, Codex, Cursor, and Antigravity).
- When shipping `.claude-plugin/marketplace.json`, never use reserved marketplace names (`agent-skills`, `claude-plugins-official`, `anthropic-marketplace`, etc.) and verify every relative `"skills"` entry resolves to an existing skill directory.
- Never include secrets, private API tokens, or proprietary customer data in examples or fixtures.
