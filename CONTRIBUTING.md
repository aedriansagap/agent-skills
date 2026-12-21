# Contributing to `aedriansagap/agent-skills`

Contributions of battle-tested skills, bug fixes, reference updates, and script improvements are welcome!

## Quality Bar

Every submitted skill must:

1. Solve a **concrete, repeatable engineering problem** (no generic prompt wrappers).
2. Follow the [agentskills.io specification](https://agentskills.io/specification) and [docs/AUTHORING.md](docs/AUTHORING.md).
3. Keep `SKILL.md` under 500 lines (ideally 100–220 lines) with deep references in `references/` and zero-dependency Node 20+ scripts in `scripts/`.
4. Register in `.claude-plugin/marketplace.json` and `README.md`.

## Pull Request Checklist

```bash
npm run validate
npm test
```

- [ ] `npm run validate` exits `0` with zero errors
- [ ] `npm test` passes all unit tests
- [ ] New scripts include at least one unit test in `scripts/validate-skills.test.mjs`
- [ ] No secrets, tokens, or proprietary client data anywhere in the diff
