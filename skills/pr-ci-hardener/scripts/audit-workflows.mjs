#!/usr/bin/env node
/**
 * Zero-dependency GitHub Actions workflow security & reliability auditor.
 * Usage: node scripts/audit-workflows.mjs [repo-root]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const rootDir = path.resolve(process.argv[2] || '.');
const workflowsDir = path.join(rootDir, '.github', 'workflows');

if (!fs.existsSync(workflowsDir)) {
  console.error(`[FAIL] No .github/workflows directory found at: ${workflowsDir}`);
  process.exit(1);
}

const files = fs
  .readdirSync(workflowsDir)
  .filter((f) => /\.ya?ml$/i.test(f))
  .sort();

if (files.length === 0) {
  console.error(`[FAIL] No workflow YAML files found in: ${workflowsDir}`);
  process.exit(1);
}

/**
 * Extract all `run:` script payloads (inline and block scalars `|` / `>`).
 * Handles GitHub Actions YAML indentation cleanly without external YAML deps.
 */
function extractRunScripts(content) {
  const lines = content.split(/\r?\n/);
  const scripts = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = line.match(/^(\s*)(?:-\s+)?run:\s*(.*)$/);
    if (!match) continue;

    const baseIndent = match[1].length + (line.trimStart().startsWith('- ') ? 2 : 0);
    const rest = match[2].trim();
    const startLine = i + 1;

    if (rest && !/^[|>][+-]?\d*$/.test(rest)) {
      scripts.push({ line: startLine, script: rest });
      continue;
    }

    // Block scalar
    const blockLines = [];
    let blockIndent = null;
    for (let j = i + 1; j < lines.length; j++) {
      const next = lines[j];
      if (next.trim() === '') {
        blockLines.push('');
        continue;
      }
      const indent = next.match(/^(\s*)/)[1].length;
      if (indent <= baseIndent) break;
      if (blockIndent === null) blockIndent = indent;
      blockLines.push(next.slice(Math.min(blockIndent, indent)));
      i = j;
    }
    scripts.push({ line: startLine, script: blockLines.join('\n') });
  }

  return scripts;
}

const UNTRUSTED_EXPR_RE =
  /\$\{\{\s*(github\.event\.(issue|pull_request|comment|review|discussion|head_commit|commits)|github\.head_ref|inputs\.)[^}]*\}\}/g;

let totalErrors = 0;
let totalWarnings = 0;

for (const file of files) {
  const fullPath = path.join(workflowsDir, file);
  const content = fs.readFileSync(fullPath, 'utf8');
  const errors = [];
  const warnings = [];
  const passes = [];

  // 1. Permissions check
  if (/^\s*permissions:/m.test(content)) {
    passes.push('Explicit permissions declared');
  } else {
    errors.push('Missing explicit permissions block (add top-level `permissions: { contents: read }` or minimal scopes)');
  }

  // 2. Concurrency check
  if (/^\s*concurrency:/m.test(content)) {
    passes.push('Concurrency group configured');
  } else {
    warnings.push('Missing `concurrency:` group (superseded PR runs may waste runner minutes)');
  }

  // 3. Job timeout check
  if (/^\s*timeout-minutes:\s*\d+/m.test(content)) {
    passes.push('Job timeout-minutes configured');
  } else {
    warnings.push('Missing `timeout-minutes` on jobs (default is 360 minutes)');
  }

  // 4. Deterministic npm install check
  if (/\bnpm\s+install\b(?!\s+-g|\s+--global)/.test(content)) {
    warnings.push('Found `npm install` in workflow—prefer `npm ci` for deterministic lockfile installs');
  }

  // 5. Audit extracted `run:` scripts for expression injection + bash syntax
  const runScripts = extractRunScripts(content);
  let bashChecked = 0;

  for (const { line, script } of runScripts) {
    const untrusted = script.match(UNTRUSTED_EXPR_RE);
    if (untrusted) {
      errors.push(
        `Line ${line}: Untrusted expression interpolated directly inside run: (${untrusted.join(', ')}) — pass via env: instead`
      );
    }

    // Replace safe GitHub expressions with placeholder tokens for bash -n parsing
    const sanitized = script.replace(/\$\{\{[^}]+\}\}/g, 'GHA_EXPR_PLACEHOLDER');
    const bashResult = spawnSync('bash', ['-n'], {
      input: sanitized,
      encoding: 'utf8',
    });

    if (bashResult.error && bashResult.error.code === 'ENOENT') {
      warnings.push('`bash` not found on PATH; skipped bash -n syntax validation');
      break;
    } else if (bashResult.status !== 0) {
      errors.push(`Line ${line}: bash -n syntax error:\n${bashResult.stderr.trim()}`);
    } else {
      bashChecked++;
    }
  }

  if (bashChecked > 0) {
    passes.push(`Verified ${bashChecked} shell run step(s) with bash -n`);
  }

  console.log(`\nWorkflow: .github/workflows/${file}`);
  for (const p of passes) console.log(`  [PASS] ${p}`);
  for (const w of warnings) console.log(`  [WARN] ${w}`);
  for (const e of errors) console.log(`  [FAIL] ${e}`);

  totalErrors += errors.length;
  totalWarnings += warnings.length;
}

console.log(
  `\nAudited ${files.length} workflow(s): ${totalWarnings} warning(s), ${totalErrors} error(s).`
);

process.exit(totalErrors > 0 ? 1 : 0);
