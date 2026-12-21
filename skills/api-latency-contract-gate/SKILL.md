---
name: api-latency-contract-gate
description: Add a zero-Docker CI latency and API contract regression gate that measures p50/p95/p99 endpoint latency budgets, validates HTTP status codes and required JSON fields, and fails pull requests on regressions. Use when setting up API smoke/performance gates in GitHub Actions, benchmarking REST endpoints locally, or enforcing JSON response contracts in CI. Do not use for distributed load testing at 10k+ RPS (use k6/Locust) or browser Core Web Vitals profiling.
license: MIT
compatibility: Requires Node.js 20+ (uses built-in fetch and performance.now; zero external dependencies).
metadata:
  author: aedriansagap
  version: "1.0.0"
  category: performance-ci
---

# Zero-Docker API Latency & Contract Regression Gate

Catch slow endpoints (N+1 queries, accidental full-table scans) and breaking JSON contract changes directly inside pull-request CI—with zero Docker containers, k6 binaries, or SaaS dependencies.

## Step 1: Define a Contract & Latency Budget Spec

Create a checked-in JSON spec (e.g., `perf/api-gate.json`) listing critical endpoints, expected status codes, required response JSON paths (dot-notation supported), and realistic p95 latency budgets:

```json
{
  "baseUrl": "http://127.0.0.1:3000",
  "defaultWarmup": 2,
  "defaultIterations": 10,
  "defaultTimeoutMs": 5000,
  "endpoints": [
    {
      "name": "Health Check",
      "method": "GET",
      "path": "/api/health",
      "expectedStatus": 200,
      "maxP95Ms": 120,
      "requiredFields": ["status", "version"]
    }
  ]
}
```

Read [references/budget-and-contract-config.md](references/budget-and-contract-config.md) for setting noise-tolerant CI latency budgets, warm-up counts, and auth header injection.

## Step 2: Run the Gate Script Locally & in CI

Execute the bundled zero-dependency CLI against any running server:

```bash
node scripts/run-contract-gate.mjs perf/api-gate.json
```

Optional overrides:
- Override target URL without editing JSON: `--base-url http://127.0.0.1:4100`
- Append a Markdown report table to GitHub Actions Step Summary: `--github-summary`

The script:
1. Sends `warmup` requests per endpoint (discarded from latency percentiles so JIT/connection pools stabilize).
2. Runs `iterations` timed requests using `performance.now()` and `AbortSignal.timeout(timeoutMs)`.
3. Verifies HTTP status code, JSON parseability (when `requiredFields` is set), and every dot-path field (e.g. `data.items`, `meta.total`).
4. Computes nearest-rank `p50`, `p95`, and `p99` latency in milliseconds.
5. Prints a Markdown results table and exits `1` if **any** endpoint violates its contract or `p95 > maxP95Ms`.

## Step 3: Wire Into GitHub Actions Without Docker

Start the app server in the background inside the PR job, poll its `/health` endpoint with a bounded timeout, run `run-contract-gate.mjs --github-summary`, and clean up the background server via `trap 'kill $SERVER_PID 2>/dev/null || true' EXIT`.

Read [references/github-pr-gate.md](references/github-pr-gate.md) for the complete drop-in GitHub Actions job template.

## Verification Gate

1. Run `node scripts/run-contract-gate.mjs <config>` against a local server and verify exit code `0`.
2. Intentionally lower one endpoint's `maxP95Ms` (or break a `requiredFields` entry) to verify the gate fails cleanly with exit code `1` and an actionable diagnostic, then restore the real budget.
3. Confirm the CI job cleans up background server processes and writes the Markdown summary table cleanly.
