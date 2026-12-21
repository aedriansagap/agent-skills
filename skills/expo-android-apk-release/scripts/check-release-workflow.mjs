#!/usr/bin/env node
/**
 * Zero-dependency Expo Android APK release readiness auditor.
 * Usage: node scripts/check-release-workflow.mjs [repo-root]
 */
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(process.argv[2] || '.');
const errors = [];
const warnings = [];
const passes = [];

function check(condition, passMsg, failMsg, isWarning = false) {
  if (condition) {
    passes.push(passMsg);
  } else if (isWarning) {
    warnings.push(failMsg);
  } else {
    errors.push(failMsg);
  }
}

// 1. Check app.json
const appJsonPath = path.join(rootDir, 'app.json');
if (!fs.existsSync(appJsonPath)) {
  errors.push('Missing app.json at repository root (if using app.config.ts, verify expo.android.package manually).');
} else {
  try {
    const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
    const expo = appJson.expo || {};
    const pkg = expo.android?.package;
    check(
      typeof pkg === 'string' && /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/i.test(pkg),
      `app.json defines valid expo.android.package (${pkg})`,
      'app.json is missing a valid reverse-DNS expo.android.package (required for non-interactive expo prebuild).'
    );
    check(
      typeof expo.version === 'string' && expo.version.trim().length > 0,
      `app.json defines expo.version (${expo.version})`,
      'app.json is missing expo.version.'
    );
    check(
      typeof expo.android?.versionCode === 'number',
      `app.json defines expo.android.versionCode (${expo.android?.versionCode})`,
      'app.json omits expo.android.versionCode (defaults to 1; set explicitly when publishing upgrades).',
      true
    );
  } catch (err) {
    errors.push(`Failed to parse app.json: ${err.message}`);
  }
}

// 2. Check .gitignore for native build & keystore safety
const gitignorePath = path.join(rootDir, '.gitignore');
if (fs.existsSync(gitignorePath)) {
  const gi = fs.readFileSync(gitignorePath, 'utf8');
  check(
    /^\/?android\/?$/m.test(gi),
    '.gitignore excludes generated android/ directory',
    '.gitignore does not exclude /android (expo prebuild output should stay untracked).',
    true
  );
  check(
    /\*\.jks/.test(gi) && /\*\.keystore/.test(gi),
    '.gitignore excludes *.jks and *.keystore signing keys',
    '.gitignore should ignore both *.jks and *.keystore to prevent accidental key commits.',
    true
  );
} else {
  warnings.push('No .gitignore found at repository root.');
}

// 3. Check Android release workflow
const workflowsDir = path.join(rootDir, '.github', 'workflows');
let releaseWorkflowPath = null;
if (fs.existsSync(workflowsDir)) {
  const candidates = fs
    .readdirSync(workflowsDir)
    .filter((f) => /\.ya?ml$/i.test(f));
  for (const file of candidates) {
    const full = path.join(workflowsDir, file);
    const content = fs.readFileSync(full, 'utf8');
    if (content.includes('assembleRelease') || content.includes('expo prebuild')) {
      releaseWorkflowPath = full;
      break;
    }
  }
}

if (!releaseWorkflowPath) {
  errors.push('No Android APK release workflow found in .github/workflows/ (expected assembleRelease / expo prebuild).');
} else {
  const wf = fs.readFileSync(releaseWorkflowPath, 'utf8');
  const relName = path.relative(rootDir, releaseWorkflowPath);
  passes.push(`Found Android release workflow: ${relName}`);

  check(
    /contents:\s*write/.test(wf),
    'Workflow explicitly scopes permissions with contents: write',
    `${relName} should explicitly set permissions: contents: write for GitHub Releases.`
  );
  check(
    /apksigner["']?\s+verify/i.test(wf),
    'Workflow verifies signed APK via apksigner verify',
    `${relName} should verify the built APK with apksigner verify before publishing.`
  );
  check(
    /sha256sum/.test(wf),
    'Workflow generates SHA-256 checksum alongside APK',
    `${relName} should generate a .sha256 checksum artifact for release integrity.`,
    true
  );
  check(
    /maven-central\.storage-download\.googleapis\.com/.test(wf),
    'Workflow configures Google Maven Central mirror to avoid runner HTTP 429 errors',
    `${relName} does not configure a Maven Central mirror; GitHub runners may hit Cloudflare HTTP 429.`,
    true
  );
  check(
    /foojay-resolver-convention/.test(wf),
    'Workflow guards Gradle 9 foojay-resolver-convention version',
    `${relName} does not pin org.gradle.toolchains.foojay-resolver-convention (may fail on Gradle 9+).`,
    true
  );
  check(
    /npm\s+test|jest|vitest/.test(wf),
    'Workflow gates APK builds on automated tests',
    `${relName} does not run tests before Expo Prebuild / Gradle.`,
    true
  );
  check(
    !/EXISTING_BODY[\s\S]{0,80}\|\s*xargs/.test(wf),
    'Workflow avoids unsafe xargs trimming on multiline release notes',
    `${relName} pipes release notes through xargs, which breaks on quotes—use tr -d '[:space:]' instead.`
  );
}

console.log(`\nExpo Android APK Release Audit: ${rootDir}`);
for (const p of passes) console.log(`  [PASS] ${p}`);
for (const w of warnings) console.log(`  [WARN] ${w}`);
for (const e of errors) console.log(`  [FAIL] ${e}`);
console.log(`\nSummary: ${passes.length} passed, ${warnings.length} warnings, ${errors.length} failed.`);

process.exit(errors.length > 0 ? 1 : 0);
