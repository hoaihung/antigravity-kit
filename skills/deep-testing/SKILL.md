---
name: deep-testing
description: "Deep 4-tier recursive testing (T1 targeted, T2 critical paths, T3 full A-Z): state branches, edge/auth/IDOR, downstream cross-view effects & No-Dead-UI."
---

# Deep Testing — 4-Tier Recursive Verification

Ensures every test pass explores **deep, multi-step branches and cross-view side effects** instead of shallow happy paths.

## 1. Scope Modes (`T1` / `T2` / `T3`)

| Mode | Scope | Best For |
| :---: | :--- | :--- |
| **`T1`** | **Targeted Deep** | Single feature, screen, PR, or bug fix. |
| **`T2`** | **Critical Paths** | Auth/permissions, finance/transactions, core CRUD, primary user journeys per role. |
| **`T3`** | **Full Matrix (A–Z)** | Every module × every role before a major release. |

**Interaction rule:**
- If the request is vague (*"test the app"*), ask one brief question to pick **`T1` / `T2` / `T3`**.
- If the scope is clear (e.g., *"test the orders page"* or *"run T2"*), build the **4-Tier Test Matrix**, execute immediately, and report per tier.

---

## 2. 4-Tier Recursive Test Engine

For every feature or flow in scope, reason through all **4 tiers**:

1. **Tier 1 — E2E Happy Path, Real Data & No-Dead-UI**
   - Full vertical slice: `UI → Handler → API/Auth → Real DB → Reload (F5)` persistence check.
   - Verify every button, form, filter, tab, link, and KPI in scope is real (no empty handlers, no fake mocks).
2. **Tier 2 — Branches & State Transitions**
   - Cover every `if/else`, status enum, and role-gated control.
   - Test both valid and **invalid** transitions (double-approve, cancel after completion, rapid double-submit).
   - Test combined filters + sorting + pagination + search (and reset).
3. **Tier 3 — Boundaries, Errors & Zero-Trust Security**
   - Empty, max-length, `0` / negative / decimal currency, date boundaries (`YYYY-MM-DD`, month/year end), special chars/XSS.
   - Unauthorized role (`403`) and **IDOR** (swapping IDs across users/tenants).
   - Network failure / API `500` / partial failure (dirty state preserved, no fake `0` flash).
4. **Tier 4 — Downstream & Cross-View Recursion**
   - After **Create / Update / Delete** on screen **A**, verify:
     - **Cross-View Parity:** Summary KPIs/dashboards match detail lists and filter definitions.
     - **Referencing screens (B):** Lists, details, and reports reflect changes with no orphaned rows.
     - **Follow-up actions:** Edit again → Delete/Undo → Browser Back/Forward → nested modals (`Escape` / scroll lock).

---

## 3. Persistence & Reporting

- For **`T2` / `T3`** (or when requested): maintain `TEST_MATRIX.md` in `docs/ai/` or `_dev/` alongside `CODE_MAP.md`, `DECISIONS.md`, and `LESSONS.md`.
- For **`T1`**: report concisely in chat and turn recurring defects into automated regression tests.
- **Report format:**
  1. 4-tier summary table (`PASS / FAIL / SKIPPED + reason`).
  2. Findings sorted by severity (`Critical / High / Medium / Low`) with: *Repro → Expected vs Actual → Root Cause*.
  3. Explicitly list untested branches (missing test accounts, seed data, or environment constraints).

---

## 4. Guardrails
- **Never** weaken tests, remove assertions, or disable validation just to force `PASS`.
- Prefer fast models (`Helium` / `flash` subagents) for running automated suites and browser E2E checks.
