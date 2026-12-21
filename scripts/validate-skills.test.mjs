import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
import {
  parseFrontmatter,
  validateSkillDir,
} from '../skills/skill-auditor-validator/scripts/validate-skill.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('parseFrontmatter parses standard fields and nested metadata map', () => {
  const md = `---
name: sample-skill
description: Does useful work. Use when testing frontmatter parsing.
license: MIT
metadata:
  author: aedriansagap
  version: "1.0.0"
---

# Sample Skill
`;
  const parsed = parseFrontmatter(md);
  assert.equal(parsed.error, undefined);
  assert.equal(parsed.fields.name, 'sample-skill');
  assert.equal(parsed.fields.license, 'MIT');
  assert.deepEqual(parsed.fields.metadata, {
    author: 'aedriansagap',
    version: '1.0.0',
  });
});

test('validateSkillDir catches mismatched folder name and broken relative links', () => {
  const tmp = makeTempDir('skill-test-');
  const dir = path.join(tmp, 'actual-folder');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'SKILL.md'),
    `---
name: wrong-name
description: Tests validation failure handling. Use when verifying broken links.
---

See [missing guide](references/does-not-exist.md).
`
  );

  const res = validateSkillDir(dir);
  assert.ok(res.errors.some((e) => e.includes('does not match parent directory')));
  assert.ok(res.errors.some((e) => e.includes('Broken relative link')));
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('validateSkillDir passes a clean spec-compliant skill with valid references', () => {
  const tmp = makeTempDir('skill-ok-');
  const dir = path.join(tmp, 'clean-skill');
  fs.mkdirSync(path.join(dir, 'references'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'references', 'guide.md'), '# Guide\n');
  fs.writeFileSync(
    path.join(dir, 'SKILL.md'),
    `---
name: clean-skill
description: Performs deterministic validation cleanly. Use when auditing markdown skills. Do not use for other files.
license: MIT
metadata:
  author: tester
  version: "1.0.0"
---

# Clean Skill

Read [guide](references/guide.md) before running steps and verifying output thoroughly.
`
  );

  const res = validateSkillDir(dir);
  assert.deepEqual(res.errors, []);
  assert.deepEqual(res.warnings, []);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('pr-ci-hardener flags missing permissions and untrusted expression interpolation', () => {
  const tmp = makeTempDir('ci-audit-');
  const wfDir = path.join(tmp, '.github', 'workflows');
  fs.mkdirSync(wfDir, { recursive: true });
  fs.writeFileSync(
    path.join(wfDir, 'unsafe.yml'),
    `name: Unsafe
on: [pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - run: echo "\${{ github.event.pull_request.title }}"
`
  );

  const script = path.join(
    repoRoot,
    'skills',
    'pr-ci-hardener',
    'scripts',
    'audit-workflows.mjs'
  );
  const run = spawnSync(process.execPath, [script, tmp], { encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.match(run.stdout, /Missing explicit permissions/);
  assert.match(run.stdout, /Untrusted expression interpolated/);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('expo-android-apk-release auditor validates $APKSIGNER verify and catches missing android.package', () => {
  const tmp = makeTempDir('apk-audit-');
  fs.mkdirSync(path.join(tmp, '.github', 'workflows'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'app.json'),
    JSON.stringify({ expo: { version: '1.1.0', android: { package: 'com.example.app', versionCode: 2 } } })
  );
  fs.writeFileSync(
    path.join(tmp, '.github', 'workflows', 'android-release.yml'),
    `name: Release
permissions:
  contents: write
jobs:
  build:
    steps:
      - run: npm test
      - run: ./gradlew assembleRelease
      - run: "$APKSIGNER" verify --verbose "$OUT_APK"
`
  );

  const script = path.join(
    repoRoot,
    'skills',
    'expo-android-apk-release',
    'scripts',
    'check-release-workflow.mjs'
  );
  const okRun = spawnSync(process.execPath, [script, tmp], { encoding: 'utf8' });
  assert.equal(okRun.status, 0, `${okRun.stdout}\n${okRun.stderr}`);

  // Missing android.package must fail
  fs.writeFileSync(path.join(tmp, 'app.json'), JSON.stringify({ expo: { version: '1.1.0' } }));
  const failRun = spawnSync(process.execPath, [script, tmp], { encoding: 'utf8' });
  assert.equal(failRun.status, 1);
  assert.match(failRun.stdout, /missing a valid reverse-DNS expo\.android\.package/);

  fs.rmSync(tmp, { recursive: true, force: true });
});

test('dotnet-modular-monolith-vsa auditor catches DbContext-in-Razor, raw SqlCommand, and cross-feature coupling', () => {
  const tmp = makeTempDir('dotnet-vsa-');
  const script = path.join(
    repoRoot,
    'skills',
    'dotnet-modular-monolith-vsa',
    'scripts',
    'audit-dotnet-boundaries.mjs'
  );

  // Clean VSA slice passes
  fs.mkdirSync(path.join(tmp, 'src', 'Shared', 'Data'), { recursive: true });
  fs.mkdirSync(path.join(tmp, 'src', 'Features', 'Orders', 'Create'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'src', 'Shared', 'Data', 'Executor.cs'),
    'using Microsoft.Data.SqlClient;\npublic class Executor { void Run() { _ = new SqlCommand("p"); } }\n'
  );
  fs.writeFileSync(
    path.join(tmp, 'src', 'Features', 'Orders', 'Create', 'Handler.cs'),
    'using MyApp.Shared.Data;\npublic class Handler {}\n'
  );
  fs.writeFileSync(
    path.join(tmp, 'src', 'Features', 'Orders', 'OrdersPage.razor'),
    '@inject Handler Handler\n<h1>Orders</h1>\n'
  );

  const okRun = spawnSync(process.execPath, [script, tmp], { encoding: 'utf8' });
  assert.equal(okRun.status, 0, `${okRun.stdout}\n${okRun.stderr}`);

  // Introduce all 3 boundary violations
  fs.writeFileSync(
    path.join(tmp, 'src', 'Features', 'Orders', 'OrdersPage.razor'),
    '@inject AppDbContext Db\n<h1>Orders</h1>\n'
  );
  fs.writeFileSync(
    path.join(tmp, 'src', 'Features', 'Orders', 'Create', 'Handler.cs'),
    'using MyApp.Features.Billing;\npublic class Handler { void Bad() { _ = new SqlCommand("x"); } }\n'
  );

  const failRun = spawnSync(process.execPath, [script, tmp], { encoding: 'utf8' });
  assert.equal(failRun.status, 1);
  assert.match(failRun.stdout, /Direct DbContext usage in \.razor/);
  assert.match(failRun.stdout, /Raw `new SqlCommand/);
  assert.match(failRun.stdout, /Cross-feature dependency from Features\/Orders -> Features\/Billing/);

  fs.rmSync(tmp, { recursive: true, force: true });
});

test('api-latency-contract-gate passes fast valid contracts and fails missing fields or latency regressions', async () => {
  const tmp = makeTempDir('api-gate-');
  const script = path.join(
    repoRoot,
    'skills',
    'api-latency-contract-gate',
    'scripts',
    'run-contract-gate.mjs'
  );

  const server = http.createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', meta: { version: '1.1.0' } }));
    } else if (req.url === '/slow') {
      setTimeout(() => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'slow' }));
      }, 60);
    } else {
      res.writeHead(404);
      res.end();
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Passing contract & budget
    const passConfig = path.join(tmp, 'pass.json');
    fs.writeFileSync(
      passConfig,
      JSON.stringify({
        baseUrl,
        defaultWarmup: 1,
        defaultIterations: 3,
        endpoints: [
          {
            name: 'Health',
            path: '/health',
            expectedStatus: 200,
            maxP95Ms: 500,
            requiredFields: ['status', 'meta.version'],
          },
        ],
      })
    );

    const { stdout: passOut } = await execFileAsync(process.execPath, [script, passConfig]);
    assert.match(passOut, /\| PASS \| `GET \/health`/);

    // 2. Missing JSON contract field fails
    const missingFieldConfig = path.join(tmp, 'missing.json');
    fs.writeFileSync(
      missingFieldConfig,
      JSON.stringify({
        baseUrl,
        defaultWarmup: 0,
        defaultIterations: 2,
        endpoints: [
          {
            name: 'Health Missing',
            path: '/health',
            expectedStatus: 200,
            requiredFields: ['status', 'meta.missingField'],
          },
        ],
      })
    );

    await assert.rejects(
      execFileAsync(process.execPath, [script, missingFieldConfig]),
      (err) => {
        assert.equal(err.code, 1);
        assert.match(err.stdout, /Missing required JSON field\(s\): meta\.missingField/);
        return true;
      }
    );

    // 3. Slow endpoint breaches maxP95Ms budget
    const slowConfig = path.join(tmp, 'slow.json');
    fs.writeFileSync(
      slowConfig,
      JSON.stringify({
        baseUrl,
        defaultWarmup: 0,
        defaultIterations: 2,
        endpoints: [
          {
            name: 'Slow Endpoint',
            path: '/slow',
            expectedStatus: 200,
            maxP95Ms: 15,
            requiredFields: ['status'],
          },
        ],
      })
    );

    await assert.rejects(
      execFileAsync(process.execPath, [script, slowConfig]),
      (err) => {
        assert.equal(err.code, 1);
        assert.match(err.stdout, /p95 latency .* exceeded budget 15ms/);
        return true;
      }
    );
  } finally {
    server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('site/skills-data.js stays in exact parity with skills/ directory', async () => {
  const { discoverSkillDirs, parseFrontmatter } = await import(
    '../skills/skill-auditor-validator/scripts/validate-skill.mjs'
  );
  const { SKILLS } = await import('../site/skills-data.js');

  const diskDirs = discoverSkillDirs(path.join(repoRoot, 'skills'));
  const diskNames = diskDirs.map((d) => path.basename(d)).sort();
  const siteNames = SKILLS.map((s) => s.name).sort();
  assert.deepEqual(siteNames, diskNames, 'site/skills-data.js must list every skill in skills/');

  for (const skill of SKILLS) {
    const dir = path.join(repoRoot, 'skills', skill.name);
    const md = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8');
    const { totalLines } = parseFrontmatter(md);
    assert.equal(skill.lines, totalLines, `Line count mismatch for ${skill.name}`);

    const refs = fs.existsSync(path.join(dir, 'references'))
      ? fs.readdirSync(path.join(dir, 'references')).sort()
      : [];
    const scripts = fs.existsSync(path.join(dir, 'scripts'))
      ? fs.readdirSync(path.join(dir, 'scripts')).sort()
      : [];
    assert.deepEqual([...skill.refs].sort(), refs, `Refs mismatch for ${skill.name}`);
    assert.deepEqual([...skill.scripts].sort(), scripts, `Scripts mismatch for ${skill.name}`);
  }

  for (const file of ['site/skills-data.js', 'site/app.js']) {
    const syntax = spawnSync(process.execPath, ['--check', path.join(repoRoot, file)], {
      encoding: 'utf8',
    });
    assert.equal(syntax.status, 0, `Syntax error in ${file}: ${syntax.stderr}`);
  }
});

test('repo-level validate-skills.mjs exits 0 with zero errors', () => {
  const script = path.join(repoRoot, 'scripts', 'validate-skills.mjs');
  const run = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
});
