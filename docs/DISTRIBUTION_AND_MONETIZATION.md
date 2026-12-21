# Distribution & Monetization Playbook (2026)

This repository uses an **Open-Core** strategy: high-utility MIT skills drive organic discovery, GitHub stars, and developer trust, while specialized deep-dive packs, templates, and ongoing updates power paid offerings.

---

## 1. Free Discovery Channels (Top of Funnel)

Distribute this public repository everywhere developers search for Agent Skills:

| Channel | How Users Install / Discover | Setup Required |
| :--- | :--- | :--- |
| **GitHub + Topics** | GitHub search & stars | Add repo topics: `agent-skills`, `agentskills`, `claude-code`, `codex`, `expo`, `react-native`, `github-actions` |
| **Vercel `skills.sh`** | `npx skills add aedriansagap/agent-skills` | Already supported via flat `skills/<name>/SKILL.md` layout (auto-indexed once installed/submitted) |
| **Claude Code Marketplaces** | `/plugin marketplace add aedriansagap/agent-skills` | Already supported via `.claude-plugin/marketplace.json` |
| **Gemini CLI / Antigravity** | `gemini skills install https://github.com/aedriansagap/agent-skills` | Already supported via `skills/<name>/SKILL.md` |
| **Community Directories** | SkillsMP, LobeHub, MCP Market | Submit GitHub repo URL once v1.0.0 tag is live |

---

## 2. Paid Platforms for Selling Pro Skill Packs (2026)

Never sell the exact same MIT files behind a paywall without added value. Instead, differentiate **Pro Packs** with:
- Domain-specialized enterprise playbooks (e.g., *.NET Modular Monolith + Vertical Slice Architecture Pack*, *Full-Stack Expo Production Release + Store Submission Suite*, *CI/CD Security & PerfGate Pack*),
- Extra executable scaffolding/audit scripts & evaluation test harnesses,
- Private repo access + ongoing SDK/framework version updates (e.g., Expo SDK 56 → 57, .NET 9 → 10),
- Commercial team licenses.

### Platform Comparison

| Platform | Best Fit | Pricing Model | Typical Creator Share | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Gumroad / Lemon Squeezy** | Direct digital bundle sales (`.zip` + private GitHub invite) to your own audience | One-time (\$19–\$79) or membership | ~90% (after platform + payment fees) | Fastest way to launch; works globally (including Philippines payouts via PayPal/Wise/Stripe depending on provider); you control customer emails & updates |
| **Agensi** (`agensi.io`) | Marketplace discovery for MCP-connected paid skills | One-time / marketplace pricing | ~70% | Built-in buyer discovery for coding agents via MCP |
| **Skillfully** (`skillfully.sh`) | Recurring subscriptions for continuously maintained skill catalogs | Monthly / annual subscription | ~80% self-referred / ~50% marketplace-referred | Strong for packs tied to fast-moving frameworks (Expo, Next.js, .NET) |
| **SkillGild** (`skillgild.dev`) | Plug-and-play paid MCP + skill tools for devs | Marketplace licensing | Varies by tier | Focused on developer-oriented MCP/agent utilities |
| **GitHub Sponsors** | Recurring support & custom team skill sponsorships | Monthly tiers | 100% (0% GitHub fee for individual accounts) | Zero friction directly on your GitHub repo (`FUNDING.yml`) |

---

## 3. Recommended Launch Sequence

1. **Tag `v1.0.0`** on `aedriansagap/agent-skills` and add GitHub repository topics.
2. **Test live installation** with `npx skills add aedriansagap/agent-skills --list` to verify discovery.
3. **Publish 2 short walkthrough posts** (Dev.to / X / Reddit `r/reactnative` & `r/ClaudeAI`) showing a real before/after win—for example, fixing Expo SDK 56 Gradle 9 + Maven Central 429 CI builds in 60 seconds using `expo-android-apk-release`.
4. **Collect demand via GitHub Issues** (`.github/ISSUE_TEMPLATE/skill-request.md`) to see which stacks developers are willing to pay for.
5. **Ship Pro Pack #1 on Gumroad / Lemon Squeezy** (plus cross-list on Agensi or Skillfully) and link it cleanly from `README.md`.
