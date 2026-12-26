---
name: skill-hub
description: "Skill directory & quick menu. Trigger on /skill-hub, \"skill menu\", \"list skills\", or skill routing recommendations."
---

# Skill Hub — Quick Directory & Workflows

When the user invokes `/skill-hub` or asks which skill to use, display the menu below and wait for a code (`01`..`06` or `00`). If the user already included a task description, load the matching skill and proceed immediately.

## Quick Menu

| Code | Category | Built-in / Core Skills *(+ optional ecosystem)* |
| :---: | :--- | :--- |
| **`01`** | **Architecture & Project Memory** | `ux-architecture-gate` *(optional: `brainstorming`, `vercel-composition-patterns`)* |
| **`02`** | **UI/UX & Animation** | `ux-architecture-gate` *(optional: `taste-skill`, `ui-ux-pro-max`, `gsap-skills`)* |
| **`03`** | **Performance & Bundle** | *(optional: `vercel-react-best-practices`, `debug-optimize-lcp`)* |
| **`04`** | **Deep Testing & Security** | `deep-testing` *(4-tier T1/T2/T3)* *(optional: `differential-review`, `insecure-defaults`, `systematic-debugging`)* |
| **`05`** | **Video & Programmatic Motion** | *(optional local plugin: `video-creative-pack` / `claude-animation-skills`)* |
| **`06`** | **Model Routing & Specialized Packs** | `model-routing-advisor` *(optional: WordPress plugin, Docs/Sheets/Slides)* |
| **`00`** | **Full A–Z Audit & Release** | Sequential: `ux-architecture-gate` + `deep-testing` + `model-routing-advisor` *(+ installed security/perf skills)* |

## 3 Standard Workflows

1. **Feature / Bugfix → Release (A–Z):**
   `/plan` + `/grill-me` *(with `model-routing-advisor`)* → Implement (`Vertical Slice`) → `deep-testing (T1/T2/T3)` → `Stop` hook check → Confirm Git commit/push.
2. **UI Redesign / New Web Screen:**
   `ux-architecture-gate` *(tokens, parity, modal safety)* → *(optional: `taste-skill` / `gsap-skills`)* → Multi-viewport browser check.
3. **Architecture & Handoff:**
   Initialize `CODE_MAP.md`, `DECISIONS.md`, `LESSONS.md` (+ `STATE.md` for long waves) via `ux-architecture-gate`.
