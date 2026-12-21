#!/usr/bin/env node
/**
 * Repository-level validator for aedriansagap/agent-skills.
 * Validates:
 *   1. Every skill under skills/ against agentskills.io specification
 *   2. .claude-plugin/marketplace.json schema, reserved names, and skill parity
 *   3. All repository GitHub Actions workflows via pr-ci-hardener auditor
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  discoverSkillDirs,
  validateSkillDir,
} from '../skills/skill-auditor-validator/scripts/validate-skill.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const skillsRoot = path.join(repoRoot, 'skills');

const RESERVED_MARKETPLACE_NAMES = new Set([
  'claude-code-marketplace',
  'claude-code-plugins',
  'claude-plugins-official',
  'anthropic-marketplace',
  'anthropic-plugins',
  'agent-skills',
  'anthropic-agent-skills',
  'life-sciences',
  'knowledge-work-plugins',
  'claude-for-legal',
  'claude-for-financial-services',
  'financial-services-plugins',
  'first-party-plugins',
  'claude-tag-plugins',
  'claude-community',
  'claude-plugins-community',
  'healthcare',
  'anthropic-plugin-directory',
  'claude-plugin-directory',
  'inline',
  'builtin',
  'skills-dir',
  'synced',
  'claude-plugin-test',
]);

let totalErrors = 0;
let totalWarnings = 0;

// 1. Validate all skills under skills/
const skillDirs = discoverSkillDirs(skillsRoot);
if (skillDirs.length === 0) {
  console.error('[FAIL] No skills found under skills/');
  process.exit(1);
}

const discoveredSkillRelPaths = new Set();

for (const dir of skillDirs) {
  const res = validateSkillDir(dir);
  const rel = './' + path.relative(repoRoot, dir).replace(/\\/g, '/');
  discoveredSkillRelPaths.add(rel);

  console.log(`\nSkill: ${res.name} (${rel})`);
  for (const p of res.passes) console.log(`  [PASS] ${p}`);
  for (const w of res.warnings) console.log(`  [WARN] ${w}`);
  for (const e of res.errors) console.log(`  [FAIL] ${e}`);

  totalErrors += res.errors.length;
  totalWarnings += res.warnings.length;
}

// 2. Validate .claude-plugin/marketplace.json
console.log('\nCatalog: .claude-plugin/marketplace.json');
const marketplacePath = path.join(repoRoot, '.claude-plugin', 'marketplace.json');
if (!fs.existsSync(marketplacePath)) {
  console.log('  [FAIL] Missing .claude-plugin/marketplace.json');
  totalErrors++;
} else {
  try {
    const catalog = JSON.parse(fs.readFileSync(marketplacePath, 'utf8'));
    const catalogErrors = [];
    const catalogPasses = [];

    if (!catalog.name || typeof catalog.name !== 'string') {
      catalogErrors.push('Missing top-level `name`.');
    } else if (RESERVED_MARKETPLACE_NAMES.has(catalog.name.toLowerCase())) {
      catalogErrors.push(`Marketplace name "${catalog.name}" is reserved by Claude Code.`);
    } else if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(catalog.name)) {
      catalogErrors.push(`Invalid marketplace name "${catalog.name}".`);
    } else {
      catalogPasses.push(`Non-reserved marketplace name "${catalog.name}"`);
    }

    if (!catalog.owner?.name) {
      catalogErrors.push('Missing `owner.name`.');
    } else {
      catalogPasses.push(`Owner declared (${catalog.owner.name})`);
    }

    if (!Array.isArray(catalog.plugins) || catalog.plugins.length === 0) {
      catalogErrors.push('`plugins` must be a non-empty array.');
    } else {
      const seenNames = new Set();
      const referencedSkills = new Set();

      for (const plugin of catalog.plugins) {
        if (!plugin.name || !plugin.source) {
          catalogErrors.push('Every plugin entry requires `name` and `source`.');
          continue;
        }
        if (seenNames.has(plugin.name)) {
          catalogErrors.push(`Duplicate plugin name "${plugin.name}".`);
        }
        seenNames.add(plugin.name);

        if (Array.isArray(plugin.skills)) {
          for (const skillPath of plugin.skills) {
            if (!skillPath.startsWith('./')) {
              catalogErrors.push(
                `Plugin "${plugin.name}" skill path "${skillPath}" must start with "./".`
              );
            } else if (!discoveredSkillRelPaths.has(skillPath)) {
              catalogErrors.push(
                `Plugin "${plugin.name}" references non-existent skill "${skillPath}".`
              );
            } else {
              referencedSkills.add(skillPath);
            }
          }
        }
      }

      for (const rel of discoveredSkillRelPaths) {
        if (!referencedSkills.has(rel)) {
          catalogErrors.push(
            `Skill "${rel}" exists in skills/ but is not listed in .claude-plugin/marketplace.json.`
          );
        }
      }

      if (catalogErrors.length === 0) {
        catalogPasses.push(
          `Verified ${catalog.plugins.length} plugin entries covering all ${discoveredSkillRelPaths.size} skills`
        );
      }
    }

    for (const p of catalogPasses) console.log(`  [PASS] ${p}`);
    for (const e of catalogErrors) console.log(`  [FAIL] ${e}`);
    totalErrors += catalogErrors.length;
  } catch (err) {
    console.log(`  [FAIL] Invalid JSON: ${err.message}`);
    totalErrors++;
  }
}

// 3. Dogfood pr-ci-hardener auditor on this repository's own workflows
const auditScript = path.join(
  skillsRoot,
  'pr-ci-hardener',
  'scripts',
  'audit-workflows.mjs'
);
const auditRes = spawnSync(process.execPath, [auditScript, repoRoot], {
  encoding: 'utf8',
});
process.stdout.write(auditRes.stdout || '');
if (auditRes.stderr) process.stderr.write(auditRes.stderr);
if (auditRes.status !== 0) {
  totalErrors++;
}

console.log(
  `\nRepository validation complete: ${skillDirs.length} skills checked, ${totalWarnings} warning(s), ${totalErrors} error(s).`
);
process.exit(totalErrors > 0 ? 1 : 0);
