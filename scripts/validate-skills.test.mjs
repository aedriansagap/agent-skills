import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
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

test('repo-level validate-skills.mjs exits 0 with zero errors', () => {
  const script = path.join(repoRoot, 'scripts', 'validate-skills.mjs');
  const run = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
});
