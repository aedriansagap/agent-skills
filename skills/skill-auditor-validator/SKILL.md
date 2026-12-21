---
name: skill-auditor-validator
description: Audit, score, and validate Agent Skills (SKILL.md packages) against the official agentskills.io specification, progressive disclosure guidelines, routing-rule description quality, relative link integrity, and script syntax. Use when creating a new skill, reviewing a skill PR, preparing a skills repository for skills.sh or Claude Code marketplaces, or diagnosing why an agent fails to trigger a skill. Do not use for linting application source code or validating MCP server JSON schemas.
license: MIT
compatibility: Requires Node.js 20+. Zero external npm dependencies.
metadata:
  author: aedriansagap
  version: "1.0.0"
  category: tooling
---

# Agent Skill Auditor & Validator

Validate and upgrade any `SKILL.md` package so it complies strictly with the [agentskills.io](https://agentskills.io/specification) open standard and triggers reliably across Antigravity, Claude Code, Codex, Cursor, and Gemini CLI.

## Step 1: Run the Deterministic Spec Validator

Validate a single skill directory or an entire `skills/` folder:

```bash
node scripts/validate-skill.mjs <path-to-skill-or-skills-dir>
```

The validator automatically checks:
- **Frontmatter syntax**: Valid opening and closing `---` YAML frontmatter block.
- **Name rules**: Required, 1–64 chars, lowercase alphanumeric + single hyphens (`/^[a-z0-9]+(-[a-z0-9]+)*$/`), exact match with parent directory name.
- **Description rules**: Required, 1–1024 chars, plus routing-quality warnings if vague or missing *"Use when..."* trigger cues.
- **Optional field constraints**: `compatibility` <= 500 chars; `metadata` values are strings.
- **Progressive disclosure budget**: Warns if `SKILL.md` exceeds 500 lines (aim for 100–220 lines with deep references offloaded to `references/`).
- **Relative file links**: Fails if any Markdown link or `scripts/` / `references/` / `assets/` path in `SKILL.md` is missing or traverses outside the skill folder (`..`).
- **Script syntax**: Runs `node --check` on every `.js` / `.mjs` script in `scripts/`.

## Step 2: Audit Against the Quality Rubric

Passing structural validation is necessary, not sufficient. Review the skill against [references/quality-rubric.md](references/quality-rubric.md) across five dimensions:

1. **Description as a Routing Rule**: Does `description` state *what the skill does*, *when to activate it* (`Use when...`), and *when NOT to activate it* (`Do not use for...`)?
2. **Actionable Over Promotional**: Does the body give step-by-step procedures, exact commands, and decision tables instead of marketing prose?
3. **Progressive Disclosure**: Are long templates, edge-case tables, and reference code moved one level deep into `references/*.md` so `SKILL.md` stays crisp?
4. **Deterministic Scripts Over Fragile Prompts**: Should any repeated mechanical check (JSON/YAML validation, regex scanning, schema checks) be offloaded to a self-contained script in `scripts/`?
5. **Clear Verification Gate**: Does the skill end with concrete exit criteria so the agent verifies its work before claiming completion?

## Step 3: Report Findings & Apply Fixes

When auditing a skill, output findings grouped as:
- **Errors** (spec violations that break discovery or installation — must fix)
- **Warnings** (progressive disclosure or weak-trigger issues — should fix)
- **High-impact upgrades** (concrete rewrites to `description`, missing anti-patterns, or missing verification gates)

Re-run `node scripts/validate-skill.mjs <target>` after edits and confirm exit code `0`.
