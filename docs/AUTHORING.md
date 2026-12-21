# Authoring High-Signal Agent Skills

This guide covers how to create a new skill for `aedriansagap/agent-skills` that passes CI and performs reliably across Antigravity, Claude Code, Codex, Cursor, and Gemini CLI.

## Directory Layout

Every skill lives in a single kebab-case folder under `skills/`:

```text
skills/<skill-name>/
├── SKILL.md              # Required: frontmatter + concise instructions (< 500 lines, target 100–220)
├── references/           # Optional: focused technical references loaded on demand (1 level deep)
├── scripts/              # Optional: self-contained Node.js 20+ (.mjs) or Python 3 scripts
└── assets/               # Optional: templates, schemas, or static lookup data
```

## Frontmatter Rules (`agentskills.io` Specification)

```yaml
---
name: my-skill-name
description: Clear summary of what it does. Use when <specific trigger situations>. Do not use for <explicit out-of-scope tasks>.
license: MIT
compatibility: Requires Node.js 20+. # Optional (<= 500 chars)
metadata:
  author: aedriansagap
  version: "1.0.0"
  category: engineering
---
```

- `name`: 1–64 chars, lowercase `a-z`, `0-9`, and single `-` only. Must match the directory name exactly.
- `description`: 1–1024 chars. Treat it as a routing rule—include exact keywords users type plus *"Use when..."* and *"Do not use for..."*.
- `metadata`: Flat string-to-string key/value pairs only.

## Writing Instructions Agents Actually Follow

1. **Lead with invariants and decision tables**, not introductory marketing copy.
2. **Use exact, copy-pasteable commands** rather than vague tool names.
3. **Offload mechanical checks to `scripts/`**: If a task requires checking JSON keys, bash syntax, or regex invariants, write a zero-dependency script in `scripts/` and instruct the agent to run it.
4. **End with a Verification Gate**: Specify exact commands and exit conditions the agent must confirm before claiming completion.

## Registering & Validating

1. Add the skill under `skills/<skill-name>/`.
2. Register the skill in `.claude-plugin/marketplace.json`.
3. Add a row to the catalog table in `README.md`.
4. Run:
   ```bash
   npm run validate
   npm test
   ```
