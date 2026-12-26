---
name: ux-architecture-gate
description: "Acceptance gate & templates for Project Memory Trio (CODE_MAP/DECISIONS/LESSONS), clean architecture, UX-first audits & project quality hooks."
---

# UX & Architecture Gate

Use when bootstrapping a project, designing major features, splitting oversized files, or auditing UI/UX and architecture before release.

## 1. Project Memory Trio (`docs/ai/` or `_dev/`)

Exclude from production deploy; inherit existing root docs (`ARCHITECTURE.md`, `DECISIONS.md`) instead of duplicating. Use `git log` for history and `CHANGELOG.md` only for releases.

- **`CODE_MAP.md`**: Architecture & infra constraints, stack/entry points, core folders, and `Feature/Route → Frontend / Backend` table.
- **`DECISIONS.md`**: Lightweight ADR log (`ADR-001`, context, settled decision — never silently reverse).
- **`LESSONS.md`**: Recurring bug root causes + prevention patterns / regression test pointers.
- **`STATE.md` *(optional, `<= 25` lines overwritten)***: `NOW / BLOCKED / LAST VERIFIED / NEXT` for long multi-wave sessions.

## 2. Infrastructure-Matched Architecture
- **Shared hosting / SSR-heavy / low SPA need**: SSR + micro-JS; keep a clean Service layer for future APIs.
- **Multi-module admin / multi-platform**: Modular Monolith (API) + decoupled SPA; communicate across modules via Contracts + safe fallbacks.
- **CMS / existing platform extensions**: Plugins/Hooks/Adapters (*Non-Core Intrusion*).
- **Financial / inventory balances**: Append-only ledger + row locking inside DB transactions.
- **Legacy `> 600` lines**: Use **Strangler-Fig** for new features instead of rewriting whole files during small fixes.

## 3. UX-First Gate Checklist
1. **Cross-View Data Parity**: Summary KPIs and detail lists share query definitions/filters.
2. **Semantic Design Tokens**: No hardcoded light/dark colors; WCAG contrast (`>= 4.5:1`) in Light & Dark modes.
3. **Safe Overlays & Modals**: Body scroll lock, `Sticky Footer` for short laptop screens, `stopPropagation` on nested `click`/`Escape`.
4. **Multi-Viewport & Touch**: `>= 44x44px` touch targets, `aria-label` on icon buttons, no primary actions hidden behind `hover`, independent table horizontal scroll, opaque sticky headers.
5. **Loading & Language**: Skeletons/spinners instead of fake `0`s; consistent `i18n` labels.

## 4. Stack Profiles (Apply Only When Matching)
- **Laravel / PHP / MySQL**: Eager-load (`with(['rel:id,name'])`), `utf8mb4_unicode_ci` for MariaDB/MySQL compatibility, never `Cache::flush()` shared session caches, relative `/storage/...` media URLs, `.env.testing` isolation & `DB::prohibitDestructiveCommands($this->app->isProduction())`.
- **React / Vite / SPA**: Lazy-load heavy routes/libs (`> 150KB`), measure before memoizing, clean up `AbortController`/timers/listeners/Object URLs on unmount, sync URL state via router.

## 5. Project Quality Hook Template (`.agents/hooks.json`)

```json
{
  "project-quality-gate": {
    "enabled": true,
    "Stop": [
      {
        "type": "command",
        "command": "node ./scripts/quality-gate.mjs",
        "timeout": 20
      }
    ]
  }
}
```

### `.agents/scripts/quality-gate.mjs`
```js
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';

function out(obj) {
  process.stdout.write(JSON.stringify(obj));
  process.exit(0);
}

try {
  const payload = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  if (payload?.continuationActive === true) out({ decision: 'allow' });
  if (payload?.fullyIdle === false) out({ decision: 'allow' });
  if (payload?.terminationReason && payload.terminationReason !== 'NO_TOOL_CALL') out({ decision: 'allow' });

  const cwd = payload?.workspacePaths?.[0] || payload?.cwd || process.cwd();
  const checks = [];
  if (fs.existsSync(path.join(cwd, 'package.json'))) {
    checks.push('npm run lint --if-present');
  }
  // if (fs.existsSync(path.join(cwd, 'artisan'))) checks.push('php artisan test --compact');

  for (const cmd of checks) {
    try {
      execSync(cmd, { cwd, timeout: 15000, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (err) {
      const detail = String(err?.stdout || err?.stderr || err?.message || '').slice(0, 600);
      out({
        decision: 'continue',
        reason: `[Project Quality Gate] "${cmd}" failed:\n${detail}\nFix before reporting completion.`,
      });
    }
  }
  out({ decision: 'allow' });
} catch {
  out({ decision: 'allow' });
}
```
