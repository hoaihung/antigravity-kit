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

const CODE_EXT_RE = /\.(?:js|jsx|ts|tsx|mjs|cjs|php|py|go|vue|svelte|css|scss|blade\.php)$/i;
const TEST_FILE_RE = /(?:\.(?:test|spec)\.|\/__tests__\/|\\__tests__\\)/i;
const SKIP_DOC_OR_LOCK_RE = /\.(?:md|txt|lock)$/i;
// Strict conflict marker check: avoid false positives on decorative `=======` comment banners.
const CONFLICT_RE = /^(?:<{7}(?:\s|$)|>{7}(?:\s|$))/;

const SECRET_PATTERNS = [
  { label: 'AWS Access Key', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: 'Private Key', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { label: 'GitHub Token', re: /\bgh[pousr]_[A-Za-z0-9_]{36,}\b/ },
  { label: 'Live API Key (sk-live/sk-proj)', re: /\bsk-(?:live|proj)-[A-Za-z0-9_-]{20,}\b/ },
  { label: 'Stripe Live Key', re: /\bsk_live_[0-9a-zA-Z]{24,}\b/ },
  { label: 'Slack Token', re: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/ },
  { label: 'Google API Key', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  {
    label: 'Database URI with credentials',
    re: /\b(?:mysql|postgres|postgresql|mongodb(?:\+srv)?|redis):\/\/[^:\s'"\/]+:[^@\s'"\/]+@(?!localhost\b|127\.0\.0\.1\b|example\.com\b|db\b|host\b)[^\s'"\/]+/i,
  },
];

const TODO_RE = /\b(?:TODO|FIXME)\s*[:(]/i;
const REACT_EMPTY_HANDLER_RE = /(?:onClick|onChange|onSubmit|onPress)\s*=\s*\{\s*\(\s*\)\s*=>\s*\{\s*\}\s*\}/;
const VUE_EMPTY_HANDLER_RE = /@click\s*=\s*["']\s*(?:\(\s*\)\s*=>\s*\{\s*\})?\s*["']/;
const DEAD_ANCHOR_RE = /<a\b[^>]*\bhref\s*=\s*["']#["'][^>]*>/i;
const ANCHOR_HANDLER_RE = /\b(?:onClick|@click|wire:click|x-on:click|data-bs-|data-toggle)\b/i;

const MAX_UNTRACKED_FILES = 20;
const MAX_UNTRACKED_BYTES = 256 * 1024;
const TRANSCRIPT_TAIL_BYTES = 65536;

function isEmptyHandlerLine(line) {
  if (REACT_EMPTY_HANDLER_RE.test(line)) return true;
  if (VUE_EMPTY_HANDLER_RE.test(line)) return true;
  if (DEAD_ANCHOR_RE.test(line) && !ANCHOR_HANDLER_RE.test(line)) return true;
  return false;
}

function turnHadModifyingTools(transcriptPath) {
  if (!transcriptPath || typeof transcriptPath !== 'string' || !fs.existsSync(transcriptPath)) {
    return true;
  }

  try {
    const stat = fs.statSync(transcriptPath);
    const readSize = Math.min(stat.size, TRANSCRIPT_TAIL_BYTES);
    if (readSize <= 0) return true;

    const fd = fs.openSync(transcriptPath, 'r');
    const buffer = Buffer.alloc(readSize);
    fs.readSync(fd, buffer, 0, readSize, stat.size - readSize);
    fs.closeSync(fd);

    const lines = buffer.toString('utf8').split(/\r?\n/).filter(Boolean);
    let lastUserIdx = -1;

    for (let i = lines.length - 1; i >= 0; i -= 1) {
      if (/"source"\s*:\s*"USER"|"type"\s*:\s*"USER_INPUT"/.test(lines[i])) {
        lastUserIdx = i;
        break;
      }
    }

    if (lastUserIdx === -1) return true;

    const turnLines = lines.slice(lastUserIdx + 1);
    const modifyingRe = /"(?:name|tool_name)"\s*:\s*"(?:edit_file|write_file|run_command)"/;
    return turnLines.some((l) => modifyingRe.test(l));
  } catch {
    return true;
  }
}

function inspectLine(currentFile, content, findings, seen) {
  if (findings.length >= 5) return;

  const isCode = CODE_EXT_RE.test(currentFile) && !TEST_FILE_RE.test(currentFile);
  const isSkipAllButSecrets = SKIP_DOC_OR_LOCK_RE.test(currentFile) || /package-lock\.json$/i.test(currentFile);

  const addFinding = (issue) => {
    const key = `${currentFile}::${issue}`;
    if (!seen.has(key) && findings.length < 5) {
      seen.add(key);
      findings.push(`${currentFile || 'unknown'}: ${issue}`);
    }
  };

  if (CONFLICT_RE.test(content.trim())) {
    addFinding('Merge conflict marker detected (<<<<<<< / >>>>>>>)');
  }

  for (const pat of SECRET_PATTERNS) {
    if (pat.re.test(content)) {
      addFinding(`Potential leaked secret (${pat.label})`);
      break;
    }
  }

  if (isSkipAllButSecrets || !isCode) {
    return;
  }

  if (TODO_RE.test(content)) {
    addFinding('New TODO/FIXME found in production code');
  }

  if (isEmptyHandlerLine(content)) {
    addFinding('Empty UI handler or dead <a href="#"> violates No-Dead-UI');
  }
}

function runGitDiff(cwd, extraArgs) {
  try {
    return execFileSync('git', ['diff', '--unified=0', ...extraArgs], {
      cwd,
      timeout: 2500,
      maxBuffer: 2 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
      encoding: 'utf8',
    });
  } catch {
    return '';
  }
}

function scanDiff(diffText, findings, seen) {
  if (!diffText) return;
  let currentFile = '';
  const lines = diffText.split(/\r?\n/);

  for (const line of lines) {
    if (findings.length >= 5) return;

    if (line.startsWith('+++ b/')) {
      currentFile = line.slice(6).trim();
      continue;
    }
    if (!line.startsWith('+') || line.startsWith('+++')) {
      continue;
    }

    inspectLine(currentFile, line.slice(1), findings, seen);
  }
}

function scanUntrackedFiles(cwd, findings, seen) {
  if (findings.length >= 5) return;
  let listOut = '';
  try {
    listOut = execFileSync('git', ['ls-files', '--others', '--exclude-standard'], {
      cwd,
      timeout: 1500,
      maxBuffer: 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
      encoding: 'utf8',
    });
  } catch {
    return;
  }

  const files = listOut
    .split(/\r?\n/)
    .map((f) => f.trim())
    .filter(Boolean)
    .filter((f) => !/(?:^|[\\/])(?:node_modules|vendor)[\\/]/.test(f))
    .slice(0, MAX_UNTRACKED_FILES);

  for (const rel of files) {
    if (findings.length >= 5) return;
    const full = path.join(cwd, rel);
    try {
      const stat = fs.statSync(full);
      if (!stat.isFile() || stat.size > MAX_UNTRACKED_BYTES) continue;
      const content = fs.readFileSync(full, 'utf8');
      if (content.includes('\0')) continue;
      for (const line of content.split(/\r?\n/)) {
        if (findings.length >= 5) return;
        inspectLine(rel.replace(/\\/g, '/'), line, findings, seen);
      }
    } catch {
      // Ignore unreadable untracked file
    }
  }
}

function main() {
  const raw = readStdin();
  let payload;
  try {
    payload = raw ? JSON.parse(raw) : {};
  } catch {
    return out({ decision: 'allow' });
  }

  // Anti-infinite-loop guard
  if (payload?.continuationActive === true) {
    return out({ decision: 'allow' });
  }

  // Do not interrupt when background tasks or subagents are still running
  if (payload?.fullyIdle === false) {
    return out({ decision: 'allow' });
  }

  if (payload?.terminationReason && payload.terminationReason !== 'NO_TOOL_CALL') {
    return out({ decision: 'allow' });
  }

  // Avoid hijacking read-only Q&A or /plan turns on repos with pre-existing WIP
  if (!turnHadModifyingTools(payload?.transcriptPath)) {
    return out({ decision: 'allow' });
  }

  const workspacePaths = Array.isArray(payload?.workspacePaths) ? payload.workspacePaths : [];
  const cwd = workspacePaths[0] || payload?.cwd || '';
  if (!cwd || typeof cwd !== 'string' || !fs.existsSync(cwd)) {
    return out({ decision: 'allow' });
  }

  try {
    const inside = execFileSync('git', ['rev-parse', '--is-inside-work-tree'], {
      cwd,
      timeout: 1500,
      stdio: ['ignore', 'pipe', 'ignore'],
      encoding: 'utf8',
    }).trim();
    if (inside !== 'true') return out({ decision: 'allow' });
  } catch {
    return out({ decision: 'allow' });
  }

  const findings = [];
  const seen = new Set();
  scanDiff(runGitDiff(cwd, []), findings, seen);
  scanDiff(runGitDiff(cwd, ['--cached']), findings, seen);
  scanUntrackedFiles(cwd, findings, seen);

  if (findings.length === 0) {
    return out({ decision: 'allow' });
  }

  const reason = [
    '[Proof-Before-Done Gate] Issues found in modified / new untracked files:',
    ...findings.map((f) => `- ${f}`),
    'Please resolve them (or justify explicitly) before reporting completion.',
  ].join('\n');

  return out({
    decision: 'continue',
    reason,
  });
}

try {
  main();
} catch {
  out({ decision: 'allow' });
}
