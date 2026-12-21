#!/usr/bin/env node
/**
 * Zero-dependency .NET Modular Monolith & Vertical Slice boundary auditor.
 * Scans *.razor and *.cs files for:
 *   1. DbContext usage inside Blazor .razor files
 *   2. Raw `new SqlCommand(...)` outside Shared/Data or Infrastructure/Data
 *   3. Cross-feature `using *.Features.<OtherModule>` imports
 *
 * Usage: node scripts/audit-dotnet-boundaries.mjs [repo-root]
 */
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(process.argv[2] || '.');
const IGNORE_DIRS = new Set(['bin', 'obj', '.git', 'node_modules', '.vs', 'packages']);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out);
    } else if (/\.(cs|razor)$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function extractFeatureModule(relPath) {
  const normalized = relPath.replace(/\\/g, '/');
  const match = normalized.match(/(?:^|\/)Features\/([^/]+)\//);
  return match ? match[1] : null;
}

const files = walk(rootDir);
if (files.length === 0) {
  console.error(`[FAIL] No .cs or .razor files found under ${rootDir}`);
  process.exit(1);
}

const errors = [];
const warnings = [];
let razorCount = 0;
let csCount = 0;

for (const file of files) {
  const rel = path.relative(rootDir, file).replace(/\\/g, '/');
  const content = fs.readFileSync(file, 'utf8');
  const isTestFile = /(?:^|\/)(tests?|specs?)\//i.test(rel) || /Tests?\.cs$/i.test(rel);

  if (file.endsWith('.razor')) {
    razorCount++;
    if (/@inject\s+[^\r\n]*DbContext\b|\bnew\s+\w*DbContext\b/.test(content)) {
      errors.push(`${rel}: Direct DbContext usage in .razor UI component (route through a slice handler instead)`);
    }
    if (/\bnew\s+SqlCommand\s*\(/.test(content)) {
      errors.push(`${rel}: Raw SqlCommand inside .razor UI component`);
    }
  } else if (file.endsWith('.cs')) {
    csCount++;
    if (!isTestFile) {
      const inDataLayer = /(?:^|\/)(Shared\/Data|Infrastructure\/Data|Data)\//i.test(rel);
      if (!inDataLayer && /\bnew\s+SqlCommand\s*\(/.test(content)) {
        errors.push(`${rel}: Raw \`new SqlCommand(...)\` outside approved Data layer (use IStoredProcedureExecutor)`);
      }

      const ownModule = extractFeatureModule(rel);
      if (ownModule) {
        const usingMatches = content.matchAll(/^\s*using\s+[A-Za-z0-9_.]*\.Features\.([A-Za-z0-9_]+)/gm);
        for (const m of usingMatches) {
          const targetModule = m[1];
          if (targetModule !== ownModule) {
            errors.push(
              `${rel}: Cross-feature dependency from Features/${ownModule} -> Features/${targetModule} (extract shared contract into Shared/)`
            );
          }
        }
      }

      if (/(?:^|\/)Shared\//.test(rel) && /^\s*using\s+[A-Za-z0-9_.]*\.Features\./m.test(content)) {
        errors.push(`${rel}: Shared layer must not import Features.* namespaces`);
      }
    }
  }
}

console.log(`\n.NET Modular Monolith Boundary Audit: ${rootDir}`);
console.log(`  Scanned ${csCount} .cs file(s) and ${razorCount} .razor file(s).`);
if (errors.length === 0) {
  console.log('  [PASS] Zero DbContext-in-Razor, raw SqlCommand, or cross-feature violations detected.');
}
for (const w of warnings) console.log(`  [WARN] ${w}`);
for (const e of errors) console.log(`  [FAIL] ${e}`);
console.log(`\nSummary: ${warnings.length} warning(s), ${errors.length} error(s).`);

process.exit(errors.length > 0 ? 1 : 0);
