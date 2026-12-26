// antigravity-kit by Hoài Hưng (@hoaihung) — https://github.com/hoaihung/antigravity-kit — MIT License
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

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

  const invocationNum = payload?.invocationNum;
  const initialNumSteps = payload?.initialNumSteps;

  if (invocationNum !== 0 || typeof initialNumSteps !== 'number' || initialNumSteps < 50) {
    return out({});
  }

  const bucket = 50 + Math.floor((initialNumSteps - 50) / 40) * 40;
  const convId = String(payload?.conversationId || 'default');
  const artifactDir = typeof payload?.artifactDirectoryPath === 'string' ? payload.artifactDirectoryPath : '';
  const statePath = artifactDir
    ? path.join(artifactDir, 'scratch', '.hook_state.json')
    : path.join(os.tmpdir(), 'agy_context_rot_state.json');

  let state = {};
  try {
    if (fs.existsSync(statePath)) {
      const parsed = JSON.parse(fs.readFileSync(statePath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        state = parsed;
      }
    }
  } catch {
    state = {};
  }

  if (typeof state[convId] === 'number' && state[convId] >= bucket) {
    return out({});
  }

  state[convId] = bucket;
  try {
    fs.mkdirSync(path.dirname(statePath), { recursive: true });
    fs.writeFileSync(statePath, JSON.stringify(state), 'utf8');
  } catch {
    // Non-fatal: still avoid breaking the invocation.
  }

  const msg = `[Context-Rot Guard — Step ${initialNumSteps}] Long session detected. Hold the 5 v6.0.2 invariants: (1) Fail-Closed Security & Tenant Isolation; (2) Vertical Slice & No-Dead-UI (no mocks/empty handlers/fake 0s); (3) Proof-Before-Done (only report PASS with real command output); (4) Independent Diff Review when modifying >= 8 logic files or touching auth/finance/DB schema; (5) Update STATE.md at the end of a wave.`;

  return out({
    injectSteps: [
      {
        systemMessage: {
          systemMessage: msg,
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
