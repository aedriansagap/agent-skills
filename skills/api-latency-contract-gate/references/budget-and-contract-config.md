# Designing Realistic CI Latency Budgets & API Contracts

Shared GitHub Actions runners (`ubuntu-latest`) have modest CPU jitter compared to dedicated hardware. Follow these calibration rules so your gate catches real regressions (N+1 queries, unindexed lookups, synchronous blocking) without flaky false positives:

## 1. Always Warm Up First

- Set `defaultWarmup: 2` (or `3` for JVM/.NET JIT endpoints) so first-hit compilation, TLS/TCP handshakes, and connection-pool initialization do not poison `p95`.
- Use `defaultIterations: 10–20` for fast local endpoints (keeps total CI gate runtime under 15 seconds while giving a meaningful `p95`).

## 2. Budget Sizing Rule of Thumb

| Endpoint Type | Typical Local p50 | Recommended CI `maxP95Ms` |
| :--- | :--- | :--- |
| Health / static metadata | 2–10 ms | `100–150 ms` |
| Simple indexed DB read | 10–40 ms | `250–400 ms` |
| Complex search / aggregation | 50–150 ms | `600–1000 ms` |

Set `maxP95Ms` to roughly **2.5x–3x** your clean CI baseline `p95`. That eliminates runner jitter noise while still failing loudly on 5x–20x regressions like N+1 loops or missing indexes.

## 3. Contract Assertions (`requiredFields`)

Check only stable, consumer-critical JSON paths using dot notation:

```json
{
  "name": "List Projects",
  "method": "GET",
  "path": "/api/v1/projects?limit=10",
  "expectedStatus": 200,
  "maxP95Ms": 300,
  "requiredFields": ["items", "meta.total", "meta.page"]
}
```

- A field passes if the path exists and its value is not `undefined` (`null` is allowed unless rejected separately; missing keys fail immediately).
- For endpoints returning a JSON array at the root, check `0.id` or verify non-empty response contracts.

## 4. Authenticated Endpoints

Pass secrets via environment variable substitution in CI (never hardcode tokens in checked-in JSON):

- Support `${ENV_VAR}` placeholders inside header values in `run-contract-gate.mjs`, e.g.:
  ```json
  "headers": {
    "Authorization": "Bearer ${API_TEST_TOKEN}"
  }
  ```
