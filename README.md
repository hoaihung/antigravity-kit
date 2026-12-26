# antigravity-kit

*Created by [Hoài Hưng](https://github.com/hoaihung)*

**[Tiếng Việt](README.vi.md)** | **English**

**Active Governance for Google Antigravity** — a lightweight, battle-tested starter kit combining a crisp engineering rule (`GEMINI.md`), **4 mechanical Node.js lifecycle hooks**, **4-tier deep testing**, and **Google AI Pro quota-aware model routing**.

> Built to move AI coding governance from *"passive rules the model might forget"* to **active, mechanically enforced guardrails** — without bloating your token budget.

---

## Why Active Governance?

| Layer | Component | What It Actually Does |
| :--- | :--- | :--- |
| **Passive Policy** | `rules/GEMINI.md` *(v6.0.2)* | 75-line universal spec covering Zero-Trust security, Adversarial Discovery, Evidence-Before-Claim, Vertical Slice / No-Dead-UI, 2-tier file limits, and Dual Verification (`>= 8` logic files or sensitive areas). |
| **SessionStart Hook** | `hooks/session-bootstrap.mjs` | Auto-injects Git branch, dirty count, detected `CODE_MAP / DECISIONS / LESSONS / STATE.md` snapshot at session startup (saves 2–3 tool calls). |
| **PreInvocation Hook** | `hooks/context-rot-guard.mjs` | Injects a concise 5-invariant reminder every 40 steps after step 50 (`invocationNum === 0`, debounced) to prevent long-session drift. |
| **PreToolUse Hook** | `hooks/safety-guard.mjs` | Splits chained commands (`;`, `&&`, `||`, `|`) & respects Windows drive paths (`"C:\"`). Hard-blocks `git push --force` / `+refspec`, `git reset --hard`, `git clean -fd`, `DROP DATABASE/SCHEMA/TABLE`, `TRUNCATE TABLE`, `artisan migrate:fresh/refresh/reset/db:wipe` (unless `--env=testing`), and recursive root deletion (`rm -rf /`, `Remove-Item -Recurse C:\`, `del /s C:\`). Forces confirmation on `git commit`, `git push` (incl. `--force-with-lease`), and `git restore .`. |
| **Stop Hook** | `hooks/proof-before-done.mjs` | Scans `git diff`, `--cached`, **and untracked new files** for merge conflict markers, leaked secrets (AWS, Private Key, GitHub, OpenAI/Stripe/Slack, Google API, DB URIs), `TODO/FIXME`, and dead UI handlers (React `onClick={() => {}}`, Vue `@click=""`, dead `<a href="#">`). Skips read-only Q&A / `/plan` turns and respects `fullyIdle === false`. |

---

## Included Skills (`skills/`)

| Skill | Purpose |
| :--- | :--- |
| **`deep-testing`** | 4-tier recursive testing (`T1` targeted, `T2` critical paths, `T3` full A–Z): Happy Path/No-Dead-UI → Branches & State → Boundaries & IDOR → Downstream Cross-View Parity. |
| **`ux-architecture-gate`** | Project Memory Trio templates (`CODE_MAP.md`, `DECISIONS.md`, `LESSONS.md`, `STATE.md`), UX-First checklist, stack profiles (Laravel/PHP & React/Vite), and a `.agents/hooks.json` quality-gate template. |
| **`model-routing-advisor`** | Gemini model & thinking-level routing matrix (`Carbon`, `Neon`, `Helium`, `Hydrogen`, `Orchestrator`) optimized for Google AI Pro quotas, including `/plan` footer rules and `/teamwork` role mapping. |
| **`skill-hub`** | Quick directory menu (`01`..`06`, `00`) and 3 end-to-end engineering workflows. |

---

## Quick Install

Requirements: **Node.js `>= 18`** and **Git**. Existing `~/.gemini/GEMINI.md` and `~/.gemini/config/hooks.json` are automatically backed up with a timestamp before overwriting.

### Windows (PowerShell)
```powershell
git clone https://github.com/hoaihung/antigravity-kit.git
cd antigravity-kit

# Default: English rule (recommended — saves ~30–40% tokens/turn)
.\install.ps1

# Optional: Vietnamese rule
.\install.ps1 -Lang vi
```

### macOS / Linux (Bash)
```bash
git clone https://github.com/hoaihung/antigravity-kit.git
cd antigravity-kit

# Default: English rule
./install.sh

# Optional: Vietnamese rule
./install.sh --lang vi
```

---

## Run the Automated Test Suite (24 Cases, Zero Dependencies)

```bash
# Test repo hooks
node tests/hooks.test.mjs

# Test your installed local hooks
node tests/hooks.test.mjs --hooks-dir "$HOME/.gemini/config/hooks"
```

---

## Recommended Third-Party Ecosystem (Not Bundled)

This repository contains **only original files** and does not redistribute third-party skills. Pair it with these awesome open-source repos as needed (package rarely used ones as toggleable local plugins to keep token overhead at `0`):

- [obra/superpowers](https://github.com/obra/superpowers) — `brainstorming`, `systematic-debugging`, `test-driven-development`
- [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) — Studio-grade anti-AI-slop frontend direction & 3-viewport visual QA
- [greensock/gsap-skills](https://github.com/greensock/gsap-skills) — Official GreenSock GSAP skills (core, ScrollTrigger, plugins, performance)
- [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) — React/Next.js performance & web design guidelines
- [artemnovitckii/claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills) — 16 programmatic 1080×1920 motion-graphic scene styles

---

## Author

Created and maintained by **Hoài Hưng** — [@hoaihung](https://github.com/hoaihung)

---

## License

[MIT](LICENSE)
