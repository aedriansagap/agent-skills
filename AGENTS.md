# AGENTS.md

Repository instructions for AI coding agents working in `aedriansagap/agent-skills`.

## Overview

This repository publishes open-standard Agent Skills conforming to [agentskills.io](https://agentskills.io/specification). Every skill lives under `skills/<skill-name>/SKILL.md` with optional one-level-deep `references/` and `scripts/` subdirectories.

## Required Validation Before Finishing

Run both commands and verify exit code `0` before committing or opening a PR:

```bash
npm run validate
npm test
```

## Authoring Rules

- **Spec compliance**: `name` must be lowercase kebab-case (`a-z`, `0-9`, `-`), 1–64 chars, no leading/trailing/double hyphens, and MUST match the parent directory name.
- **Routing-grade descriptions**: Frontmatter `description` (<= 1024 chars) must specify concrete triggers (*"Use when..."*) and negative boundaries (*"Do not use for..."*).
- **Progressive disclosure**: Keep every `SKILL.md` concise and under 500 lines (aim for 100–220 lines). Move deep technical tables, troubleshooting guides, and templates into `references/*.md` linked with relative paths.
- **Zero-dependency scripts**: Scripts under `scripts/` must run on Node.js 20+ using built-in modules only (no third-party `npm install` required for skill consumers), emit clear exit codes, and handle missing files gracefully.
- **Marketplace sync**: Whenever adding, renaming, or removing a skill under `skills/`, update `.claude-plugin/marketplace.json` and the catalog table in `README.md`.
- **No secrets or credentials**: Never commit API keys, keystores, tokens, or proprietary client data.
