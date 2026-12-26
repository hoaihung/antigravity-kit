// antigravity-kit by Hoài Hưng (@hoaihung) — https://github.com/hoaihung/antigravity-kit — MIT License
import fs from 'node:fs';

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

function out(obj) {
  process.stdout.write(JSON.stringify(obj));
  process.exit(0);
}

/**
 * Split a shell command line into individual command segments on ;, &&, ||, &, |, or newlines,
 * respecting single/double quotes and Windows drive-root trailing backslashes (e.g. "C:\").
 */
function splitCommandSegments(cmd) {
  const segments = [];
  let buf = '';
  let quote = null;

  for (let i = 0; i < cmd.length; i += 1) {
    const ch = cmd[i];
    const prev = i > 0 ? cmd[i - 1] : '';

    if (quote) {
      if (ch === quote) {
        const isUnixEscaped = prev === '\\' && quote === '"';
        const isWinDriveRootEnd =
          quote === '"' &&
          prev === '\\' &&
          (/^[A-Za-z]:\\$/.test(buf.slice(-3)) || i + 1 === cmd.length || /[\s;&|]/.test(cmd[i + 1]));
        if (!isUnixEscaped || isWinDriveRootEnd) {
          quote = null;
        }
      }
      buf += ch;
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
      continue;
    }

    if (ch === '\r' || ch === '\n' || ch === ';') {
      if (buf.trim()) segments.push(buf.trim());
      buf = '';
      continue;
    }

    if (ch === '|' || ch === '&') {
      if (buf.trim()) segments.push(buf.trim());
      buf = '';
      if (cmd[i + 1] === ch) i += 1;
      continue;
    }

    buf += ch;
  }

  if (buf.trim()) segments.push(buf.trim());
  return segments;
}

const READ_ONLY_PRINT_OR_SEARCH_RE = /^(?:Select-String|grep|rg|findstr|echo|Write-Output|Write-Host)\b/i;
const GIT_PREFIX_RE = /^\s*git(?:\s+(?:-C|-c|--git-dir|--work-tree)\s+(?:"[^"]*"|'[^']*'|\S+)|\s+--[a-z-]+(?:=\S+)?)*\s+/i;
const SQL_DESTRUCTIVE_RE = /\b(?:DROP\s+DATABASE|DROP\s+SCHEMA|DROP\s+TABLE|TRUNCATE\s+TABLE)\b/i;
const ARTISAN_DESTRUCTIVE_RE = /^(?:php\s+)?artisan\s+(?:migrate:fresh|migrate:refresh|migrate:reset|db:wipe)\b/i;
const RM_ROOT_RE = /^rm\s+[^\r\n]*-(?:[a-z]*r[a-z]*)\s+\/(?:\*|\s|$)/i;
const WIN_DEL_CMD_RE = /^(?:Remove-Item|ri|rd|rmdir|del|erase)\b/i;
const WIN_RECURSE_RE = /(?:^|\s)(?:-Recurse|\/s)(?=\s|$)/i;
const DRIVE_ROOT_TARGET_RE = /(?:^|\s)['"]?(?:[A-Za-z]:\\\*?|\/\*?)['"]?(?=\s|$)/;

function stripGitPrefix(seg) {
  const m = seg.match(GIT_PREFIX_RE);
  return m ? seg.slice(m[0].length) : null;
}

function checkHardDeny(seg) {
  const isReadOnly = READ_ONLY_PRINT_OR_SEARCH_RE.test(seg);
  const gitRest = stripGitPrefix(seg);

  if (gitRest !== null) {
    if (/^push\b/i.test(gitRest)) {
      if (/(?:^|\s)(?:--force(?:\s|$)|--force-if-includes\b|-f(?:\s|$)|\+[^\s-])/i.test(gitRest.slice(4))) {
        return 'Global Safety Hook (Rule 2): Blocked git push --force / -f / +refspec.';
      }
    }

    if (/^reset\b[^\r\n]*\s--hard\b/i.test(gitRest)) {
      return 'Global Safety Hook (Rule 2): Blocked git reset --hard to protect uncommitted changes.';
    }

    if (/^clean\b/i.test(gitRest)) {
      const cleanArgs = gitRest.slice(5);
      const hasCombinedForce = /(?:^|\s)-(?:[a-z]*f[a-z]*[dx]|[a-z]*[dx][a-z]*f)(?:\s|$)/i.test(cleanArgs);
      const hasSeparateForce =
        /(?:^|\s)-[a-z]*f[a-z]*(?:\s|$)/i.test(cleanArgs) &&
        /(?:^|\s)-[a-z]*[dx][a-z]*(?:\s|$)/i.test(cleanArgs);
      if (hasCombinedForce || hasSeparateForce) {
        return 'Global Safety Hook (Rule 2): Blocked git clean -fd/-fdx to prevent deleting untracked files.';
      }
    }
  }

  if (!isReadOnly && SQL_DESTRUCTIVE_RE.test(seg)) {
    return 'Global Safety Hook (Rule 2/9): Blocked destructive SQL (DROP DATABASE/SCHEMA/TABLE, TRUNCATE TABLE).';
  }

  if (ARTISAN_DESTRUCTIVE_RE.test(seg) && !/--env=testing\b/i.test(seg)) {
    return 'Global Safety Hook (Rule 2/9): Blocked artisan migrate:fresh/refresh/reset/db:wipe without --env=testing.';
  }

  if (RM_ROOT_RE.test(seg)) {
    return 'Global Safety Hook (Rule 2): Blocked recursive deletion targeting filesystem root.';
  }

  if (WIN_DEL_CMD_RE.test(seg) && WIN_RECURSE_RE.test(seg) && DRIVE_ROOT_TARGET_RE.test(seg)) {
    return 'Global Safety Hook (Rule 2): Blocked recursive deletion targeting drive root.';
  }

  return null;
}

function checkForceAsk(seg) {
  const gitRest = stripGitPrefix(seg);
  if (gitRest === null) return null;

  if (/^commit\b/i.test(gitRest)) {
    return 'Global Safety Hook (Rule 2): Please confirm before running git commit.';
  }

  if (/^push\b/i.test(gitRest)) {
    return 'Global Safety Hook (Rule 2): Please confirm before running git push.';
  }

  if (/^(?:checkout\s+--\s+\.|restore\s+\.)(?:\s|$)/i.test(gitRest)) {
    return 'Global Safety Hook (Rule 2): This command overwrites uncommitted changes. Please confirm.';
  }

  return null;
}

function main() {
  const raw = readStdin();
  let payload;
  try {
    payload = raw ? JSON.parse(raw) : {};
  } catch {
    return out({ decision: 'allow' });
  }

  const cmd = String(payload?.toolCall?.args?.CommandLine ?? '');
  if (!cmd.trim()) {
    return out({ decision: 'allow' });
  }

  const segments = splitCommandSegments(cmd);

  // Pass 1: evaluate ALL segments for hard deny first (so `git commit; git push --force` denies)
  for (const seg of segments) {
    const denyReason = checkHardDeny(seg);
    if (denyReason) {
      return out({ decision: 'deny', reason: denyReason });
    }
  }

  // Pass 2: evaluate segments for force_ask
  for (const seg of segments) {
    const askReason = checkForceAsk(seg);
    if (askReason) {
      return out({ decision: 'force_ask', reason: askReason });
    }
  }

  return out({ decision: 'allow' });
}

try {
  main();
} catch {
  out({ decision: 'allow' });
}
