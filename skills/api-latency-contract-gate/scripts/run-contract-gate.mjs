#!/usr/bin/env node
/**
 * Zero-dependency API Latency & Contract Regression Gate CLI.
 * Usage:
 *   node scripts/run-contract-gate.mjs <config.json> [--base-url http://127.0.0.1:3000] [--github-summary]
 */
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

function parseArgs(argv) {
  const args = { configPath: null, baseUrl: null, githubSummary: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--base-url' && argv[i + 1]) {
      args.baseUrl = argv[++i];
    } else if (arg === '--github-summary') {
      args.githubSummary = true;
    } else if (!arg.startsWith('-') && !args.configPath) {
      args.configPath = arg;
    }
  }
  return args;
}

function interpolateEnv(value) {
  if (typeof value !== 'string') return value;
  return value.replace(/\$\{([A-Z0-9_]+)\}/g, (_, key) => process.env[key] ?? '');
}

function hasPath(obj, dotPath) {
  const parts = dotPath.split('.');
  let current = obj;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return false;
    }
    if (!(part in current)) return false;
    current = current[part];
  }
  return current !== undefined;
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)
  );
  return sorted[idx];
}

async function measureEndpoint(baseUrl, ep, defaults) {
  const method = (ep.method || 'GET').toUpperCase();
  const url = new URL(ep.path, baseUrl).toString();
  const warmup = ep.warmup ?? defaults.warmup;
  const iterations = ep.iterations ?? defaults.iterations;
  const timeoutMs = ep.timeoutMs ?? defaults.timeoutMs;
  const expectedStatus = ep.expectedStatus ?? 200;
  const requiredFields = ep.requiredFields ?? [];

  const headers = {};
  for (const [k, v] of Object.entries(ep.headers || {})) {
    headers[k] = interpolateEnv(v);
  }
  let body;
  if (ep.body !== undefined) {
    body = typeof ep.body === 'string' ? ep.body : JSON.stringify(ep.body);
    if (!headers['Content-Type'] && !headers['content-type']) {
      headers['Content-Type'] = 'application/json';
    }
  }

  const failures = [];
  const timings = [];

  for (let i = 0; i < warmup + iterations; i++) {
    const isMeasured = i >= warmup;
    const start = performance.now();
    let res;
    try {
      res = await fetch(url, {
        method,
        headers,
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      failures.push(`Request error: ${err.message}`);
      break;
    }
    const text = await res.text();
    const elapsed = performance.now() - start;

    if (res.status !== expectedStatus) {
      failures.push(`Expected HTTP ${expectedStatus}, received ${res.status}`);
      break;
    }

    if (requiredFields.length > 0 && (i === warmup || (!isMeasured && i === 0))) {
      let json;
      try {
        json = JSON.parse(text);
      } catch {
        failures.push('Response body is not valid JSON');
        break;
      }
      const missing = requiredFields.filter((field) => !hasPath(json, field));
      if (missing.length > 0) {
        failures.push(`Missing required JSON field(s): ${missing.join(', ')}`);
        break;
      }
    }

    if (isMeasured) {
      timings.push(elapsed);
    }
  }

  timings.sort((a, b) => a - b);
  const p50 = percentile(timings, 50);
  const p95 = percentile(timings, 95);
  const p99 = percentile(timings, 99);

  if (
    failures.length === 0 &&
    typeof ep.maxP95Ms === 'number' &&
    p95 > ep.maxP95Ms
  ) {
    failures.push(`p95 latency ${p95.toFixed(1)}ms exceeded budget ${ep.maxP95Ms}ms`);
  }

  return {
    name: ep.name || `${method} ${ep.path}`,
    method,
    path: ep.path,
    p50,
    p95,
    p99,
    budget: ep.maxP95Ms ?? null,
    passed: failures.length === 0,
    failures,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.configPath) {
    console.error(
      'Usage: node scripts/run-contract-gate.mjs <config.json> [--base-url <url>] [--github-summary]'
    );
    process.exit(1);
  }

  const configFull = path.resolve(args.configPath);
  const config = JSON.parse(fs.readFileSync(configFull, 'utf8'));
  const baseUrl = args.baseUrl || config.baseUrl;
  if (!baseUrl) {
    console.error('[FAIL] Missing baseUrl in config or --base-url flag.');
    process.exit(1);
  }
  if (!Array.isArray(config.endpoints) || config.endpoints.length === 0) {
    console.error('[FAIL] Config must define a non-empty `endpoints` array.');
    process.exit(1);
  }

  const defaults = {
    warmup: config.defaultWarmup ?? 2,
    iterations: config.defaultIterations ?? 10,
    timeoutMs: config.defaultTimeoutMs ?? 5000,
  };

  const results = [];
  for (const ep of config.endpoints) {
    results.push(await measureEndpoint(baseUrl, ep, defaults));
  }

  const lines = [
    '### API Latency & Contract Gate Report',
    '',
    '| Status | Endpoint | p50 | p95 | p99 | Budget (p95) | Notes |',
    '| :--- | :--- | ---: | ---: | ---: | ---: | :--- |',
  ];

  let failedCount = 0;
  for (const r of results) {
    if (!r.passed) failedCount++;
    const status = r.passed ? 'PASS' : 'FAIL';
    const budgetText = r.budget !== null ? `${r.budget}ms` : '—';
    const notes = r.passed ? 'OK' : r.failures.join('; ');
    lines.push(
      `| ${status} | \`${r.method} ${r.path}\` (${r.name}) | ${r.p50.toFixed(1)}ms | ${r.p95.toFixed(1)}ms | ${r.p99.toFixed(1)}ms | ${budgetText} | ${notes} |`
    );
  }

  const report = lines.join('\n') + '\n';
  console.log('\n' + report);

  if (args.githubSummary && process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '\n' + report);
  }

  process.exit(failedCount > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(`[FAIL] Unhandled error: ${err.message}`);
  process.exit(1);
});
