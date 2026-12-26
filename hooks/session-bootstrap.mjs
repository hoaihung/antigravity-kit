// antigravity-kit by Hoài Hưng (@hoaihung) — https://github.com/hoaihung/antigravity-kit — MIT License
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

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

function main() {
  const raw = readStdin();
  let payload;
  try {
    payload = raw ? JSON.parse(raw) : {};
  } catch {
    return out({});
  }

  const workspacePaths = Array.isArray(payload?.workspacePaths) ? payload.workspacePaths : [];
  const root = workspacePaths[0] || payload?.cwd || '';
  if (!root || typeof root !== 'string' || !fs.existsSync(root)) {
    return out({});
  }

  const memoryDirs = [
    path.join(root, 'docs', 'ai'),
    path.join(root, '_dev'),
    root,
  ];
  const targetNames = ['CODE_MAP.md', 'DECISIONS.md', 'LESSONS.md', 'STATE.md'];
  const found = {};

  for (const name of targetNames) {
    for (const dir of memoryDirs) {
      const candidate = path.join(dir, name);
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        found[name] = path.relative(root, candidate).replace(/\\/g, '/');
        break;
      }
    }
  }

  let gitBranch = '';
  let dirtyCount = 0;
  try {
    gitBranch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd: root,
      timeout: 1500,
      stdio: ['ignore', 'pipe', 'ignore'],
      encoding: 'utf8',
    }).trim();

    const statusOut = execFileSync('git', ['status', '--porcelain'], {
      cwd: root,
      timeout: 1500,
      stdio: ['ignore', 'pipe', 'ignore'],
      encoding: 'utf8',
    });
    dirtyCount = statusOut.split(/\r?\n/).filter(Boolean).length;
  } catch {
    // Not a git repo or git unavailable — ignore safely.
  }

  const foundKeys = Object.keys(found);
  if (!gitBranch && foundKeys.length === 0) {
    return out({});
  }

  const lines = ['[Session Bootstrap — Active Governance v6.0.2]'];
  if (gitBranch) {
    lines.push(`- Git branch: \`${gitBranch}\` (${dirtyCount} uncommitted changes)`);
  }
  if (foundKeys.length > 0) {
    const mapped = foundKeys.map((k) => `\`${found[k]}\``).join(', ');
    lines.push(`- Project Memory files: ${mapped}`);
    lines.push('- Read `CODE_MAP.md` / `DECISIONS.md` before proposing architectural changes.');
  }

  if (found['STATE.md']) {
    try {
      const statePath = path.join(root, found['STATE.md']);
      const rawState = fs.readFileSync(statePath, 'utf8').trim();
      const trimmedLines = rawState.split(/\r?\n/).slice(0, 25).join('\n');
      const snippet = trimmedLines.length > 1200 ? `${trimmedLines.slice(0, 1200)}\n...` : trimmedLines;
      if (snippet) {
        lines.push('', '### STATE.md Snapshot', snippet);
      }
    } catch {
      // Ignore unreadable STATE.md
    }
  }

  return out({
    injectSteps: [
      {
        systemMessage: {
          systemMessage: lines.join('\n'),
        },
      },
    ],
  });
}

try {
  main();
} catch {
  out({});
}
