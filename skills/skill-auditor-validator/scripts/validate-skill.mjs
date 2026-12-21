#!/usr/bin/env node
/**
 * Standalone zero-dependency Agent Skills specification validator (agentskills.io).
 * Usage: node scripts/validate-skill.mjs <skill-dir-or-skills-root>
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Lightweight YAML frontmatter parser tailored to agentskills.io SKILL.md metadata.
 * Supports top-level scalar fields, quoted values, folded/literal scalars, and one-level maps (e.g., metadata:).
 */
export function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    return { error: 'Missing YAML frontmatter delimited by --- at the top of SKILL.md.' };
  }

  const rawYaml = match[1];
  const body = markdown.slice(match[0].length);
  const lines = rawYaml.split(/\r?\n/);
  const fields = {};
  let currentMapKey = null;

  const stripQuotes = (val) => {
    const trimmed = val.trim();
    if (
      (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'"))
    ) {
      return trimmed.slice(1, -1);
    }
    return trimmed;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('#')) continue;

    // Indented key under a map (e.g. metadata:)
    const nested = line.match(/^[ \t]+([A-Za-z0-9_-]+):\s*(.*)$/);
    if (nested && currentMapKey) {
      if (typeof fields[currentMapKey] !== 'object' || fields[currentMapKey] === null) {
        fields[currentMapKey] = {};
      }
      fields[currentMapKey][nested[1]] = stripQuotes(nested[2]);
      continue;
    }

    currentMapKey = null;
    const top = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!top) {
      return { error: `Invalid YAML frontmatter line ${i + 2}: "${line}"` };
    }

    const [, key, rawVal] = top;
    const trimmed = rawVal.trim();

    if (trimmed === '') {
      // Nested map (like metadata:)
      fields[key] = {};
      currentMapKey = key;
    } else if (/^[|>][+-]?$/.test(trimmed)) {
      const block = [];
      for (let j = i + 1; j < lines.length; j++) {
        if (/^[ \t]+/.test(lines[j]) || lines[j].trim() === '') {
          block.push(lines[j].replace(/^[ \t]+/, ''));
          i = j;
        } else {
          break;
        }
      }
      fields[key] = block.join(trimmed.startsWith('>') ? ' ' : '\n').trim();
    } else {
      fields[key] = stripQuotes(trimmed);
    }
  }

  return { fields, body, totalLines: markdown.split(/\r?\n/).length };
}

/**
 * Strip fenced code blocks before scanning Markdown links so template examples do not trigger false positives.
 */
function stripCodeFences(markdown) {
  return markdown.replace(/^```[\s\S]*?^```/gm, '');
}

export function validateSkillDir(skillDir) {
  const absDir = path.resolve(skillDir);
  const dirName = path.basename(absDir);
  const skillFile = path.join(absDir, 'SKILL.md');

  const errors = [];
  const warnings = [];
  const passes = [];

  if (!fs.existsSync(skillFile)) {
    return {
      dir: absDir,
      name: dirName,
      errors: [`Missing required SKILL.md in ${absDir}`],
      warnings,
      passes,
    };
  }

  const content = fs.readFileSync(skillFile, 'utf8');
  const parsed = parseFrontmatter(content);
  if (parsed.error) {
    return {
      dir: absDir,
      name: dirName,
      errors: [parsed.error],
      warnings,
      passes,
    };
  }

  const { fields, body, totalLines } = parsed;

  // 1. Validate `name`
  const name = fields.name;
  if (typeof name !== 'string' || !name.trim()) {
    errors.push('Frontmatter is missing required `name` field.');
  } else {
    if (name.length > 64) {
      errors.push(`Frontmatter \`name\` exceeds 64 characters (${name.length}).`);
    }
    if (!NAME_RE.test(name)) {
      errors.push(
        `Frontmatter \`name\` "${name}" must be lowercase alphanumeric with single hyphens only.`
      );
    }
    if (name !== dirName) {
      errors.push(
        `Frontmatter \`name\` "${name}" does not match parent directory "${dirName}".`
      );
    }
    if (name.length <= 64 && NAME_RE.test(name) && name === dirName) {
      passes.push(`Valid skill name "${name}" matching directory`);
    }
  }

  // 2. Validate `description`
  const description = fields.description;
  if (typeof description !== 'string' || !description.trim()) {
    errors.push('Frontmatter is missing required `description` field.');
  } else if (description.length > 1024) {
    errors.push(
      `Frontmatter \`description\` exceeds 1024 characters (${description.length}).`
    );
  } else {
    passes.push(`Valid description (${description.length} chars)`);
    if (description.length < 40) {
      warnings.push(
        'Description is very short (< 40 chars); include concrete trigger keywords and "Use when..." guidance.'
      );
    }
    if (!/\b(use when|when |trigger|for )\b/i.test(description)) {
      warnings.push(
        'Description lacks explicit activation cues (e.g. "Use when...").'
      );
    }
  }

  // 3. Validate optional `compatibility`
  if (fields.compatibility !== undefined) {
    if (typeof fields.compatibility !== 'string' || fields.compatibility.length > 500) {
      errors.push('Frontmatter `compatibility` must be a string <= 500 characters.');
    }
  }

  // 4. Validate optional `metadata`
  if (fields.metadata !== undefined) {
    if (typeof fields.metadata !== 'object' || fields.metadata === null) {
      errors.push('Frontmatter `metadata` must be a key-value map of strings.');
    } else {
      for (const [k, v] of Object.entries(fields.metadata)) {
        if (typeof v !== 'string') {
          errors.push(`Frontmatter metadata.${k} must be a string.`);
        }
      }
    }
  }

  // 5. Progressive disclosure line budget
  if (totalLines > 500) {
    warnings.push(
      `SKILL.md is ${totalLines} lines (recommended <= 500 lines; offload detail to references/).`
    );
  } else {
    passes.push(`Progressive disclosure budget OK (${totalLines} lines <= 500)`);
  }

  if (body.trim().length < 50) {
    warnings.push('SKILL.md body is unusually sparse (< 50 chars).');
  }

  // 6. Validate relative Markdown links in SKILL.md
  const prose = stripCodeFences(body);
  const linkRe = /\[[^\]]+\]\(([^)]+)\)/g;
  let linkCount = 0;
  for (const m of prose.matchAll(linkRe)) {
    const rawTarget = m[1].trim().split('#')[0];
    if (
      !rawTarget ||
      /^(https?:|mailto:|tel:|file:)/i.test(rawTarget) ||
      rawTarget.startsWith('#')
    ) {
      continue;
    }
    linkCount++;
    const resolved = path.resolve(absDir, rawTarget);
    if (!resolved.startsWith(absDir + path.sep) && resolved !== absDir) {
      errors.push(`Relative link escapes skill root: "${rawTarget}"`);
    } else if (!fs.existsSync(resolved)) {
      errors.push(`Broken relative link in SKILL.md: "${rawTarget}"`);
    }
  }
  if (linkCount > 0 && errors.every((e) => !e.includes('Relative link') && !e.includes('Broken relative'))) {
    passes.push(`Verified ${linkCount} relative link(s)`);
  }

  // 7. Syntax-check any Node scripts under scripts/
  const scriptsDir = path.join(absDir, 'scripts');
  if (fs.existsSync(scriptsDir) && fs.statSync(scriptsDir).isDirectory()) {
    const scriptFiles = fs
      .readdirSync(scriptsDir)
      .filter((f) => /\.(m?js|cjs)$/i.test(f));
    let checked = 0;
    for (const file of scriptFiles) {
      const full = path.join(scriptsDir, file);
      const res = spawnSync(process.execPath, ['--check', full], {
        encoding: 'utf8',
      });
      if (res.status !== 0) {
        errors.push(`Script syntax error in scripts/${file}: ${res.stderr.trim()}`);
      } else {
        checked++;
      }
    }
    if (checked > 0) {
      passes.push(`Syntax-checked ${checked} Node script(s)`);
    }
  }

  return { dir: absDir, name: name || dirName, errors, warnings, passes };
}

export function discoverSkillDirs(targetPath) {
  const abs = path.resolve(targetPath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Target path does not exist: ${abs}`);
  }
  if (fs.existsSync(path.join(abs, 'SKILL.md'))) {
    return [abs];
  }
  return fs
    .readdirSync(abs, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(abs, entry.name))
    .filter((dir) => fs.existsSync(path.join(dir, 'SKILL.md')))
    .sort();
}

// CLI execution
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const target = process.argv[2] || '.';
  let dirs;
  try {
    dirs = discoverSkillDirs(target);
  } catch (err) {
    console.error(`[FAIL] ${err.message}`);
    process.exit(1);
  }

  if (dirs.length === 0) {
    console.error(`[FAIL] No SKILL.md files found under ${path.resolve(target)}`);
    process.exit(1);
  }

  let totalErrors = 0;
  let totalWarnings = 0;

  for (const dir of dirs) {
    const result = validateSkillDir(dir);
    console.log(`\nSkill: ${result.name} (${path.relative(process.cwd(), result.dir) || '.'})`);
    for (const p of result.passes) console.log(`  [PASS] ${p}`);
    for (const w of result.warnings) console.log(`  [WARN] ${w}`);
    for (const e of result.errors) console.log(`  [FAIL] ${e}`);
    totalErrors += result.errors.length;
    totalWarnings += result.warnings.length;
  }

  console.log(
    `\nValidated ${dirs.length} skill(s): ${totalWarnings} warning(s), ${totalErrors} error(s).`
  );
  process.exit(totalErrors > 0 ? 1 : 0);
}
