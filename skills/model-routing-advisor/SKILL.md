---
name: model-routing-advisor
description: "Recommend optimal Gemini models (Helium/Hydrogen/Neon/Carbon/Orchestrator) for Google AI Pro on /plan, /grill-me, A-Z review, and /teamwork."
---

# Model Routing Advisor

Routes tasks to the right Gemini model and thinking level in Antigravity (Google AI Pro) to optimize **quality**, **speed**, and **quota**.

## 1. Model & Thinking Level Matrix

| Model | Thinking Level | Best For | Quota Note |
| :--- | :--- | :--- | :--- |
| **Gemini 4 Carbon** | `Medium` / `High` | Core cross-module architecture, high-risk business/finance logic, deep security & auth audits. | Highest quota burn — use only for architecture decisions & security hotspots. |
| **Orchestrator (Carbon)** | Auto | End-to-end execution of high-risk architecture plans (Carbon plans/reviews, `Helium`/`Hydrogen` executes). | Cheaper than pure Carbon throughout. |
| **Gemini 4 Neon** | `Medium` / `High` *(rarely `XHigh`)* | Daily driver: E2E features, multi-file refactors, perf tuning, multi-layer debugging. | Best quality/cost balance; only escalate to `XHigh` if `High` stalls. |
| **Orchestrator (Neon)** | Auto | End-to-end execution after `/plan` mixing medium/hard logic with repetitive edits (Neon plans, `Helium`/`Hydrogen` codes & tests). | Very quota-efficient for execution phases. |
| **Gemini Helium** | `Low` / `Medium` / `High` / `XHigh` | Fast default executor (~2x faster, ~40% fewer output tokens than Hydrogen): CRUD/UI from templates, migrations, tests, repetitive edits, `/swarm`; `Low` for codebase scans & log reading. | Most quota-efficient daily executor. |
| **Gemini 4 Hydrogen** | `Low` / `Medium` / `High` | Fast baseline fallback for well-specified simple tasks. | Fast and lightweight. |

### Recommended Orchestrator Settings (Google AI Pro)
- **`Orchestrator Model`:** **`Gemini Neon Medium`** *(switch per-conversation to `Orchestrator (Carbon)` only for high-risk architecture/security/finance work).*
- **`Executor Model`:** **`Gemini Helium Medium`** *(balances speed, quota savings, and fewer edit/test mistakes than `Low`).*

## 2. Mandatory Output Format for `/plan` & `/grill-me`
Always append a short model suggestion block at the **end of the chat message** (never inside the Implementation Plan artifact):
1. **Per-phase split** (if distinct phases exist: UI/scaffolding → `Helium`, core logic → `Neon`/`Carbon`).
2. **One continuous pick** (e.g., `Orchestrator (Neon)` or `Gemini Helium (Medium)`).
3. **Thinking-level guardrail**: remind to drop to `Medium`/`Low` when `High`/`XHigh` is unnecessary.

## 3. 5-Step A–Z Review & Release Pipeline
1. **Map routes & checklist** — `Gemini Helium (Low)` (or `research` subagent with `flash`).
2. **Static review & security audit** — `Gemini Neon (High)` + `Gemini Carbon (Medium/High)` on auth/finance/concurrency hotspots.
3. **Automated tests & build** — `Gemini Helium (Medium/High)` (escalate to `Neon (Medium)` after 2 failed fix attempts).
4. **E2E runtime verification** — `Gemini Neon (Medium)` + `browser` subagent (`flash`) for web apps.
5. **Triage, fix & regression** — `Orchestrator (Neon)` or `Neon` + `Helium`.

## 4. `/teamwork` (`swarm`) Role Mapping
Check active IDs via `swarm(action="models")` and assign:
- Docs/log scan → `Gemini Helium (Low)`
- UI, CRUD, migration, tests → `Gemini Helium (Medium)`
- Complex business logic / multi-layer bugs → `Gemini Neon (High)`
- Core security / cross-module architecture → `Gemini Carbon (Medium/High)`
