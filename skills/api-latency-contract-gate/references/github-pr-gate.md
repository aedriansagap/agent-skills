# GitHub Actions Zero-Docker API Gate Job

Drop this job into `.github/workflows/ci.yml` to spin up your app server, wait for readiness, run the latency & contract gate, and post a Markdown report directly into the Actions Job Summary:

```yaml
  api-gate:
    name: API Latency & Contract Gate
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - name: Start server & run API contract gate
        env:
          PORT: '4100'
          NODE_ENV: test
        run: |
          npm run start > /tmp/server.log 2>&1 &
          SERVER_PID=$!
          trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT

          # Wait up to 30 seconds for health endpoint
          for i in $(seq 1 30); do
            if curl -sf "http://127.0.0.1:${PORT}/api/health" >/dev/null; then
              break
            fi
            if ! kill -0 "$SERVER_PID" 2>/dev/null; then
              echo "Server exited prematurely:"
              cat /tmp/server.log
              exit 1
            fi
            sleep 1
          done

          node scripts/run-contract-gate.mjs perf/api-gate.json \
            --base-url "http://127.0.0.1:${PORT}" \
            --github-summary
```

## Why `trap` Matters

Without `trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT`, a failing gate step can leave an orphan server process hanging until the job hits `timeout-minutes`.
