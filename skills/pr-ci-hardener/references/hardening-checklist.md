# GitHub Actions Hardening Checklist

## 1. Prevent Script Injection via `env:`

**Vulnerable** (shell evaluates characters like `$(...)`, backticks, or quotes in PR title or inputs):

```yaml
- name: Greet PR
  run: echo "Checking PR: ${{ github.event.pull_request.title }}"
```

**Hardened**:

```yaml
- name: Greet PR
  env:
    PR_TITLE: ${{ github.event.pull_request.title }}
  run: printf 'Checking PR: %s\n' "$PR_TITLE"
```

Apply this rule to ALL dynamic expressions inside `run:`—especially `github.event.*`, `github.head_ref`, and `inputs.*`.

## 2. Least-Privilege `permissions`

Always declare explicit top-level `permissions:`:

```yaml
# Read-only CI (typecheck, test, lint, bundle)
permissions:
  contents: read
```

If only one job out of three publishes a release or comments on a PR, set top-level `permissions: {}` and grant the narrowest scope on that specific job only.

## 3. Smart Concurrency Groups

Cancel superseded PR runs while allowing `main` pushes and release tags to complete cleanly:

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
```

## 4. Deterministic Dependency Installation & Caching

- Use `npm ci` (never `npm install`) so lockfiles are respected strictly.
- Enable built-in caching on `actions/setup-node@v4` (`cache: 'npm'`).
- Pin Node major versions explicitly (`node-version: '22'`), matching `package.json` `engines.node`.

## 5. Bash Portability & Quoting Pitfalls

| Anti-Pattern | Problem | Safer Replacement |
| :--- | :--- | :--- |
| `if [ -z "$(echo "$BODY" \| xargs)" ]` | `xargs` fails with unmatched quote error on apostrophes (`'`) or quotes (`"`) in Markdown | `if [ -z "$(printf '%s' "$BODY" \| tr -d '[:space:]')" ]` |
| `echo "$USER_VAR"` | Interprets flags like `-n` or `-e` | `printf '%s\n' "$USER_VAR"` |
| Unquoted `$GITHUB_OUTPUT` / `$APK_PATH` | Word-splits on spaces | Always double-quote: `"$GITHUB_OUTPUT"`, `"$APK_PATH"` |
| `rm /tmp/secret` without trap | Temp secret survives if earlier command fails under `set -e` | Add `trap 'rm -f /tmp/secret' EXIT` before writing the file |

## 6. Recommended Baseline PR CI Template

```yaml
name: CI

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  verify:
    name: Typecheck & Test
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run typecheck
      - run: npm test -- --watchAll=false --ci
```
