---
name: pr-ci-hardener
description: Audit and harden GitHub Actions CI/CD workflows for security, reliability, and speed. Enforces least-privilege permissions, PR concurrency cancellation, job timeouts, shell-injection prevention via env vars, bash syntax verification, and fast test/typecheck gates. Use when creating, reviewing, or hardening files under .github/workflows/. Do not use for GitLab CI, Jenkins, CircleCI, or application-level security audits.
license: MIT
compatibility: Requires Node.js 20+ and bash (for shell syntax validation).
metadata:
  author: aedriansagap
  version: "1.0.0"
  category: devops-ci
---

# GitHub Actions PR CI Hardener

Audit existing `.github/workflows/*.yml` files—or scaffold new PR verification pipelines—so workflows are least-privilege, deterministic, fast to fail, and resistant to shell-injection bugs.

## Step 1: Run the Automated Workflow Auditor

Start by auditing all workflows in the target repository:

```bash
node scripts/audit-workflows.mjs <path-to-repo>
```

The script checks every `.github/workflows/*.{yml,yaml}` file for:
- Missing top-level or job-level `permissions` block (prevents unintended default write tokens).
- Missing `concurrency` group (prevents duplicate PR runs wasting runner minutes).
- Missing `timeout-minutes` on jobs (prevents hung builds burning 6 hours of quota).
- Untrusted GitHub expression interpolation inside `run:` blocks (e.g., `${{ github.event.pull_request.title }}`, `${{ github.event.issue.body }}`, `${{ inputs.* }}` expanded directly by shell instead of passed through `env:`).
- Non-deterministic `npm install` instead of `npm ci`.
- Shell syntax errors in `run:` scripts via `bash -n`.

## Step 2: Apply the Hardening Rules

Work through failures and warnings in strict priority order:

1. **Eliminate expression injection first**: Move every `${{ ... }}` expression used inside `run:` into step-level `env:` variables and quote `"$VAR"` in bash. Never interpolate user-controlled strings (PR titles, branch names, commit messages, `workflow_dispatch` inputs) directly into `run:`.
2. **Lock down `GITHUB_TOKEN` permissions**:
   - PR / lint / test workflows: `permissions: { contents: read }`.
   - Release workflows: `permissions: { contents: write }` (grant write only to the job that publishes releases).
3. **Add smart concurrency**:
   - Cancel stale runs on pull requests, but never cancel in-flight pushes to `main` or release tags:
     ```yaml
     concurrency:
       group: ${{ github.workflow }}-${{ github.ref }}
       cancel-in-progress: ${{ github.event_name == 'pull_request' }}
     ```
4. **Bound every job with `timeout-minutes`**: Set `10–15` for lint/typecheck/unit-test jobs and `30–40` for mobile native builds.
5. **Order steps fail-fast**: Run `npm ci` → typecheck → unit tests → bundle/native build. Never waste 10 minutes compiling binaries before checking types and tests.
6. **Guard shell scripts**: Avoid `xargs` for trimming arbitrary or multiline strings (use `tr -d '[:space:]'`), quote variable expansions, and avoid printing secrets or tokens.

Read [references/hardening-checklist.md](references/hardening-checklist.md) for concrete before/after YAML patterns and common shell pitfalls.

## Step 3: Verify Before Pushing

1. Re-run `node scripts/audit-workflows.mjs <path-to-repo>` and confirm `0` errors.
2. Confirm every new or edited step command runs cleanly locally (e.g. `npm run typecheck`, `npm test -- --watchAll=false --ci`).
3. If editing a workflow on a PR branch, verify the PR check passes on GitHub Actions before merging.
