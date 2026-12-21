import {
  MARKETPLACE_NAME,
  REPO_SLUG,
  REPO_URL,
  SKILLS,
} from './skills-data.js';

const INSTALL_COMMANDS = {
  npx: {
    cmd: `npx skills add ${REPO_SLUG}`,
    display: `npx skills add ${REPO_SLUG}`,
    prompt: '$',
    note: "Works across 70+ agents (Cursor, Codex, Claude Code, Copilot, Cline) via Vercel's open skills CLI.",
  },
  claude: {
    cmd: `/plugin marketplace add ${REPO_SLUG}\n/plugin install full-stack-pack@${MARKETPLACE_NAME}`,
    display: `/plugin marketplace add ${REPO_SLUG}\n/plugin install full-stack-pack@${MARKETPLACE_NAME}`,
    prompt: '>',
    note: 'Registers the non-reserved aedriansagap-skills marketplace and installs all 10 skills (or pick mobile-ci-pack / backend-reliability-pack).',
  },
  gemini: {
    cmd: `gemini skills install ${REPO_URL}`,
    display: `gemini skills install ${REPO_URL}`,
    prompt: '$',
    note: 'Installs directly from GitHub into Gemini CLI using the flat skills/<name>/SKILL.md discovery layout.',
  },
  manual: {
    cmd: `git clone ${REPO_URL}.git && cp -r agent-skills/skills/* .agents/skills/`,
    display: `git clone ${REPO_URL}.git && cp -r agent-skills/skills/* .agents/skills/`,
    prompt: '$',
    note: 'Discovered automatically by Antigravity and Codex from your workspace .agents/skills/ directory.',
  },
};

const TERMINAL_DEMOS = {
  validate: {
    cmd: 'npm run validate',
    meta: '10 skills · marketplace.json · CI audit',
    status: 'EXIT 0 · 0 ERRORS',
    lines: [
      { cls: 'term-muted', text: 'Skill: api-latency-contract-gate (71 lines <= 500)' },
      { cls: 'term-pass', text: '  [PASS] Valid name · 2 links · 1 Node script checked' },
      { cls: 'term-muted', text: 'Skill: dotnet-modular-monolith-vsa (62 lines <= 500)' },
      { cls: 'term-pass', text: '  [PASS] Valid name · 2 links · 1 Node script checked' },
      { cls: 'term-muted', text: 'Skill: expo-android-apk-release (85 lines <= 500)' },
      { cls: 'term-pass', text: '  [PASS] Valid name · 2 links · 1 Node script checked' },
      { cls: 'term-muted', text: 'Catalog: .claude-plugin/marketplace.json' },
      { cls: 'term-pass', text: '  [PASS] Non-reserved "aedriansagap-skills" (13 entries)' },
      { cls: 'term-muted', text: 'Workflows: validate-skills.yml, pages.yml' },
      { cls: 'term-pass', text: '  [PASS] Permissions, concurrency, timeouts & bash -n' },
      { cls: 'term-muted', text: '' },
      { cls: 'term-pass', text: 'Complete: 10 skills checked, 0 warnings, 0 errors.' },
    ],
  },
  latency: {
    cmd: 'node scripts/run-contract-gate.mjs perf/api.json',
    meta: 'Node 20+ fetch + performance.now() p50/p95/p99',
    status: 'EXIT 1 · REGRESSION',
    lines: [
      { cls: 'term-muted', text: '### API Latency & Contract Gate Report' },
      { cls: 'term-muted', text: '' },
      { cls: 'term-muted', text: 'Status | Endpoint           |  p50  |  p95  | Budget' },
      { cls: 'term-muted', text: '-------+--------------------+-------+-------+-------' },
      { cls: 'term-pass', text: 'PASS   | GET /api/health    | 4.2ms | 8.1ms | 100ms' },
      { cls: 'term-pass', text: 'PASS   | GET /api/projects  | 28ms  | 54ms  | 250ms' },
      { cls: 'term-fail', text: 'FAIL   | GET /api/search    | 194ms | 412ms | 300ms' },
      { cls: 'term-muted', text: '' },
      { cls: 'term-fail', text: '  -> /api/search: p95 412.6ms exceeded budget 300ms' },
      { cls: 'term-warn', text: '  -> Report appended to $GITHUB_STEP_SUMMARY' },
    ],
  },
  dotnet: {
    cmd: 'node scripts/audit-dotnet-boundaries.mjs ./src',
    meta: 'Scans *.cs & *.razor for architectural drift',
    status: 'EXIT 1 · 3 VIOLATIONS',
    lines: [
      { cls: 'term-muted', text: '.NET Modular Monolith Audit: ./src' },
      { cls: 'term-muted', text: '  Scanned 84 .cs file(s) and 29 .razor file(s).' },
      { cls: 'term-muted', text: '' },
      { cls: 'term-fail', text: '  [FAIL] Features/Orders/OrdersPage.razor' },
      { cls: 'term-fail', text: '         Direct DbContext injection in .razor UI' },
      { cls: 'term-fail', text: '  [FAIL] Features/Orders/Create/Handler.cs' },
      { cls: 'term-fail', text: '         Raw `new SqlCommand` outside Data layer' },
      { cls: 'term-fail', text: '  [FAIL] Features/Orders/Create/Handler.cs' },
      { cls: 'term-fail', text: '         Cross-feature import: Orders -> Billing' },
      { cls: 'term-muted', text: '' },
      { cls: 'term-warn', text: 'Summary: 0 warnings, 3 errors. Move contract to Shared/.' },
    ],
  },
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function copyText(text, buttonEl, defaultLabel = 'Copy') {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    buttonEl.textContent = 'Copied';
    buttonEl.classList.add('is-copied');
    window.setTimeout(() => {
      buttonEl.textContent = defaultLabel;
      buttonEl.classList.remove('is-copied');
    }, 1600);
  } catch {
    buttonEl.textContent = 'Failed';
    window.setTimeout(() => {
      buttonEl.textContent = defaultLabel;
    }, 1400);
  }
}

/* ---------- Hero Install Switcher ---------- */

let activeAgent = 'npx';
const heroCmdEl = document.getElementById('hero-install-cmd');
const heroNoteEl = document.getElementById('hero-install-note');
const heroCopyBtn = document.getElementById('hero-copy-btn');
const installTabs = document.querySelectorAll('.install-tab');

function renderInstallAgent(agentKey) {
  activeAgent = agentKey;
  const spec = INSTALL_COMMANDS[agentKey];
  installTabs.forEach((tab) => {
    tab.setAttribute('aria-selected', String(tab.dataset.agent === agentKey));
  });
  const lines = spec.display.split('\n');
  heroCmdEl.innerHTML = lines
    .map(
      (line) =>
        `<span class="cmd-prompt">${escapeHtml(spec.prompt)}</span>${escapeHtml(line)}`
    )
    .join('\n');
  heroNoteEl.textContent = spec.note;
}

installTabs.forEach((tab) => {
  tab.addEventListener('click', () => renderInstallAgent(tab.dataset.agent));
});

heroCopyBtn.addEventListener('click', () => {
  copyText(INSTALL_COMMANDS[activeAgent].cmd, heroCopyBtn, 'Copy');
});

/* ---------- Interactive Terminal Demo ---------- */

const termOutputEl = document.getElementById('terminal-output');
const termMetaEl = document.getElementById('terminal-meta');
const termStatusEl = document.getElementById('terminal-status');
const demoTabs = document.querySelectorAll('.demo-tab');

function renderTerminalDemo(demoKey) {
  const demo = TERMINAL_DEMOS[demoKey];
  demoTabs.forEach((tab) => {
    tab.setAttribute('aria-selected', String(tab.dataset.demo === demoKey));
  });

  const linesHtml = demo.lines
    .map(
      (l) => `<span class="term-line ${l.cls}">${escapeHtml(l.text || ' ')}</span>`
    )
    .join('');

  termOutputEl.innerHTML = `<span class="term-cmd">${escapeHtml(demo.cmd)}</span>${linesHtml}`;
  termMetaEl.textContent = demo.meta;
  termStatusEl.textContent = demo.status;
  termStatusEl.style.color = demo.status.includes('EXIT 0')
    ? 'var(--terminal-green)'
    : 'var(--terminal-amber)';
}

demoTabs.forEach((tab) => {
  tab.addEventListener('click', () => renderTerminalDemo(tab.dataset.demo));
});

/* ---------- Filterable Skill Catalog ---------- */

let activeFilter = 'all';
let searchTerm = '';

const catalogGrid = document.getElementById('catalog-grid');
const filterButtons = document.querySelectorAll('.filter-btn');
const searchInput = document.getElementById('catalog-search');

function matchesFilters(skill) {
  if (activeFilter === 'mobile-ci' && skill.pack !== 'mobile-ci') return false;
  if (
    activeFilter === 'backend-reliability' &&
    skill.pack !== 'backend-reliability'
  ) {
    return false;
  }
  if (activeFilter === 'with-script' && skill.scripts.length === 0) return false;

  if (searchTerm) {
    const haystack = [
      skill.name,
      skill.packLabel,
      skill.category,
      skill.summary,
      skill.description,
      ...skill.refs,
      ...skill.scripts,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(searchTerm);
  }
  return true;
}

function renderCatalog() {
  const filtered = SKILLS.filter(matchesFilters);

  if (filtered.length === 0) {
    catalogGrid.innerHTML = `
      <div class="empty-state">
        <strong>No matching skills found</strong> for "${escapeHtml(searchTerm)}".
        Try searching for <code>expo</code>, <code>gradle</code>, <code>dotnet</code>, <code>sql</code>, or <code>p95</code>.
      </div>
    `;
    return;
  }

  catalogGrid.innerHTML = filtered
    .map((skill) => {
      const cliBadge =
        skill.scripts.length > 0
          ? `<span class="meta-script">CLI: ${escapeHtml(skill.scripts[0])}</span>`
          : '<span>Playbook + Refs</span>';

      return `
        <article class="skill-card" data-skill="${escapeHtml(skill.name)}">
          <div>
            <div class="skill-top">
              <h3 class="skill-slug">${escapeHtml(skill.name)}</h3>
              <span class="skill-pack">${escapeHtml(skill.packLabel)}</span>
            </div>
            <p class="skill-summary">${escapeHtml(skill.summary)}</p>
          </div>

          <div>
            <div class="skill-meta">
              <span>${skill.lines} lines</span>
              <span>${skill.refs.length} ref${skill.refs.length === 1 ? '' : 's'}</span>
              ${cliBadge}
            </div>
          </div>

          <div class="skill-actions">
            <button
              type="button"
              class="copy-btn skill-copy"
              data-copy-skill="${escapeHtml(skill.name)}"
            >Copy npx install</button>
            <button
              type="button"
              class="skill-inspect"
              data-inspect-skill="${escapeHtml(skill.name)}"
            >Inspect SKILL.md</button>
          </div>
        </article>
      `;
    })
    .join('');
}

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter;
    filterButtons.forEach((b) =>
      b.setAttribute('aria-pressed', String(b === btn))
    );
    renderCatalog();
  });
});

searchInput.addEventListener('input', (e) => {
  searchTerm = e.target.value.trim().toLowerCase();
  renderCatalog();
});

catalogGrid.addEventListener('click', (e) => {
  const copyTrigger = e.target.closest('[data-copy-skill]');
  if (copyTrigger) {
    const slug = copyTrigger.dataset.copySkill;
    copyText(
      `npx skills add ${REPO_SLUG} --skill ${slug}`,
      copyTrigger,
      'Copy npx install'
    );
    return;
  }

  const inspectTrigger = e.target.closest('[data-inspect-skill]');
  if (inspectTrigger) {
    openSkillDrawer(inspectTrigger.dataset.inspectSkill);
  }
});

/* ---------- Slide-Over Skill Inspector Drawer ---------- */

const drawer = document.getElementById('skill-drawer');
const backdrop = document.getElementById('drawer-backdrop');
const drawerTitle = document.getElementById('drawer-title');
const drawerSubtitle = document.getElementById('drawer-subtitle');
const drawerBody = document.getElementById('drawer-body');
const drawerCloseBtn = document.getElementById('drawer-close');
let lastFocusedEl = null;

function openSkillDrawer(skillName) {
  const skill = SKILLS.find((s) => s.name === skillName);
  if (!skill) return;

  lastFocusedEl = document.activeElement;
  drawerTitle.textContent = skill.name;
  drawerSubtitle.textContent = `${skill.packLabel} · ${skill.lines} lines · MIT License`;

  const frontmatterYaml = [
    '---',
    `name: ${skill.name}`,
    `description: ${skill.description}`,
    'license: MIT',
    skill.compatibility ? `compatibility: ${skill.compatibility}` : null,
    'metadata:',
    '  author: aedriansagap',
    '  version: "1.0.0"',
    `  category: ${skill.category}`,
    '---',
  ]
    .filter(Boolean)
    .join('\n');

  const npxCmd = `npx skills add ${REPO_SLUG} --skill ${skill.name}`;
  const claudeCmd = `/plugin install ${skill.name}@${MARKETPLACE_NAME}`;
  const baseGithub = `${REPO_URL}/blob/main/skills/${skill.name}`;

  const files = [
    { path: 'SKILL.md', label: 'Core Playbook', url: `${baseGithub}/SKILL.md` },
    ...skill.refs.map((r) => ({
      path: `references/${r}`,
      label: 'Reference Doc',
      url: `${baseGithub}/references/${r}`,
    })),
    ...skill.scripts.map((s) => ({
      path: `scripts/${s}`,
      label: 'Executable CLI (Node 20+)',
      url: `${baseGithub}/scripts/${s}`,
    })),
  ];

  drawerBody.innerHTML = `
    <div>
      <p class="drawer-section-label">Key Capabilities</p>
      <ul class="plan-list" style="padding: 10px 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);">
        ${skill.highlights
          .map(
            (h) =>
              `<li><span class="plan-check" aria-hidden="true">+</span><span>${escapeHtml(h)}</span></li>`
          )
          .join('')}
      </ul>
    </div>

    <div>
      <p class="drawer-section-label">Install This Skill</p>
      <div class="drawer-install-stack">
        <div class="drawer-install-row">
          <code>${escapeHtml(npxCmd)}</code>
          <button type="button" class="copy-btn" data-drawer-copy="${escapeHtml(npxCmd)}">Copy</button>
        </div>
        <div class="drawer-install-row">
          <code>${escapeHtml(claudeCmd)}</code>
          <button type="button" class="copy-btn" data-drawer-copy="${escapeHtml(claudeCmd)}">Copy</button>
        </div>
      </div>
    </div>

    <div>
      <p class="drawer-section-label">Bundled Files (${files.length})</p>
      <ul class="drawer-list">
        ${files
          .map(
            (f) => `
          <li>
            <a class="drawer-file-link" href="${escapeHtml(f.url)}" target="_blank" rel="noreferrer">
              <span>${escapeHtml(f.path)}</span>
              <span style="color: var(--ink-muted); font-size: 11.5px;">${escapeHtml(f.label)} &nearr;</span>
            </a>
          </li>
        `
          )
          .join('')}
      </ul>
    </div>

    <div>
      <p class="drawer-section-label">Verified agentskills.io Frontmatter</p>
      <pre class="drawer-code">${escapeHtml(frontmatterYaml)}</pre>
    </div>
  `;

  drawer.classList.add('is-open');
  backdrop.classList.add('is-open');
  drawer.setAttribute('aria-hidden', 'false');
  backdrop.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  drawerCloseBtn.focus();
}

function closeSkillDrawer() {
  drawer.classList.remove('is-open');
  backdrop.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true');
  backdrop.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
    lastFocusedEl.focus();
  }
}

drawerBody.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-drawer-copy]');
  if (btn) {
    copyText(btn.dataset.drawerCopy, btn, 'Copy');
  }
});

drawerCloseBtn.addEventListener('click', closeSkillDrawer);
backdrop.addEventListener('click', closeSkillDrawer);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
    closeSkillDrawer();
  }
});

/* ---------- Boot ---------- */
renderInstallAgent('npx');
renderTerminalDemo('validate');
renderCatalog();
