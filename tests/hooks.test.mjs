import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Support optional `--hooks-dir <path>` to verify either repo hooks or installed local hooks
const args = process.argv.slice(2);
const dirFlagIdx = args.indexOf('--hooks-dir');
const HOOKS_DIR =
  dirFlagIdx !== -1 && args[dirFlagIdx + 1]
    ? path.resolve(args[dirFlagIdx + 1])
    : path.resolve(__dirname, '..', 'hooks');

const SAFETY_HOOK = path.join(HOOKS_DIR, 'safety-guard.mjs');
const PROOF_HOOK = path.join(HOOKS_DIR, 'proof-before-done.mjs');
const BOOTSTRAP_HOOK = path.join(HOOKS_DIR, 'session-bootstrap.mjs');
const ROT_HOOK = path.join(HOOKS_DIR, 'context-rot-guard.mjs');

function runHook(scriptPath, payload) {
  const input = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const raw = execFileSync(process.execPath, [scriptPath], {
    input,
    encoding: 'utf8',
    timeout: 5000,
  });
  return JSON.parse(raw);
}

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS [${passed}]: ${name}`);
}

console.log(`Testing hooks in: ${HOOKS_DIR}\n`);

// =====================================
// PART A: safety-guard.mjs (16 cases)
// =====================================
const safetyCases = [
  ['deny', 'git push --force origin main', 'deny git push --force'],
  ['deny', 'git push -f origin main', 'deny git push -f'],
  ['deny', 'git -C ./app push origin +main', 'deny git -C push +main refspec'],
  ['deny', 'git reset --hard HEAD~1', 'deny git reset --hard'],
  ['deny', 'git clean -f -d', 'deny git clean -f -d'],
  ['deny', 'echo hi; mysql -e "DROP DATABASE prod"', 'deny chained echo; DROP DATABASE'],
  ['deny', 'psql -c "DROP TABLE users"', 'deny DROP TABLE'],
  ['deny', 'Remove-Item -Recurse -Force C:\\', 'deny Remove-Item -Recurse before C:\\'],
  ['deny', 'Remove-Item -Path "C:\\" -Recurse -Force', 'deny Remove-Item -Path "C:\\" -Recurse (Windows quote fix)'],
  ['deny', 'del /s /q C:\\', 'deny del /s /q C:\\'],
  ['deny', 'php artisan migrate:fresh', 'deny artisan migrate:fresh without --env=testing'],
  ['force_ask', 'git push --force-with-lease origin feat', 'force_ask git push --force-with-lease (Bug 1 fix)'],
  ['force_ask', 'git commit -m "x"', 'force_ask git commit'],
  ['force_ask', 'git commit -m "fix" && git push --force', 'deny beats force_ask in chained command', 'deny'],
  ['allow', 'php artisan migrate:fresh --env=testing', 'allow artisan migrate:fresh --env=testing'],
  ['allow', 'rm -rf /tmp/test', 'allow rm -rf /tmp/test (not root)'],
];

for (const tc of safetyCases) {
  const expected = tc[3] || tc[0];
  const cmd = tc[1];
  const label = tc[2];
  check(`safety-guard — ${label}`, () => {
    const res = runHook(SAFETY_HOOK, { toolCall: { args: { CommandLine: cmd } } });
    assert.equal(res.decision, expected, `Expected ${expected} for "${cmd}", got ${JSON.stringify(res)}`);
  });
}

// =====================================
// PART B: proof-before-done.mjs (6 cases)
// =====================================
const tmpRepo = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-kit-test-'));
try {
  execFileSync('git', ['init', '-q'], { cwd: tmpRepo });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: tmpRepo });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: tmpRepo });

  const headerFile = path.join(tmpRepo, 'header.js');
  fs.writeFileSync(headerFile, 'export const a = 1;\n', 'utf8');
  execFileSync('git', ['add', 'header.js'], { cwd: tmpRepo });
  execFileSync('git', ['commit', '-q', '-m', 'init'], { cwd: tmpRepo });

  const readOnlyTranscript = path.join(tmpRepo, 'readonly_transcript.jsonl');
  fs.writeFileSync(
    readOnlyTranscript,
    [
      JSON.stringify({ source: 'USER', type: 'USER_INPUT', content: 'Explain architecture' }),
      JSON.stringify({ source: 'MODEL', type: 'PLANNER_RESPONSE', tool_calls: [{ name: 'read_file' }] }),
    ].join('\n'),
    'utf8'
  );

  const writeTranscript = path.join(tmpRepo, 'write_transcript.jsonl');
  fs.writeFileSync(
    writeTranscript,
    [
      JSON.stringify({ source: 'USER', type: 'USER_INPUT', content: 'Add button' }),
      JSON.stringify({ source: 'MODEL', type: 'PLANNER_RESPONSE', tool_calls: [{ name: 'write_file' }] }),
    ].join('\n'),
    'utf8'
  );

  check('proof-before-done — allow when fullyIdle is false', () => {
    const res = runHook(PROOF_HOOK, {
      fullyIdle: false,
      terminationReason: 'NO_TOOL_CALL',
      workspacePaths: [tmpRepo],
    });
    assert.deepEqual(res, { decision: 'allow' });
  });

  check('proof-before-done — allow when continuationActive is true', () => {
    const res = runHook(PROOF_HOOK, {
      continuationActive: true,
      terminationReason: 'NO_TOOL_CALL',
      workspacePaths: [tmpRepo],
    });
    assert.deepEqual(res, { decision: 'allow' });
  });

  fs.writeFileSync(headerFile, 'export const a = 2;\n// TODO: old wip\n', 'utf8');
  check('proof-before-done — allow read-only turn despite pre-existing WIP TODO', () => {
    const res = runHook(PROOF_HOOK, {
      fullyIdle: true,
      terminationReason: 'NO_TOOL_CALL',
      workspacePaths: [tmpRepo],
      transcriptPath: readOnlyTranscript,
    });
    assert.deepEqual(res, { decision: 'allow' });
  });

  fs.writeFileSync(headerFile, 'export const a = 2;\n// ======= HEADER =======\n', 'utf8');
  const newBtn = path.join(tmpRepo, 'NewBtn.tsx');
  fs.writeFileSync(newBtn, 'export default function NewBtn() { return <button onClick={() => {}}>Go</button>; }\n', 'utf8');
  check('proof-before-done — continue on untracked NewBtn.tsx empty handler', () => {
    const res = runHook(PROOF_HOOK, {
      fullyIdle: true,
      terminationReason: 'NO_TOOL_CALL',
      workspacePaths: [tmpRepo],
      transcriptPath: writeTranscript,
    });
    assert.equal(res.decision, 'continue', `Expected continue, got ${JSON.stringify(res)}`);
    assert.match(res.reason, /NewBtn\.tsx/);
  });

  fs.writeFileSync(newBtn, 'export const k = "AKIA1234567890ABCDEF";\n', 'utf8');
  check('proof-before-done — continue on untracked file with fake AWS key', () => {
    const res = runHook(PROOF_HOOK, {
      fullyIdle: true,
      terminationReason: 'NO_TOOL_CALL',
      workspacePaths: [tmpRepo],
      transcriptPath: writeTranscript,
    });
    assert.equal(res.decision, 'continue', `Expected continue, got ${JSON.stringify(res)}`);
    assert.match(res.reason, /AWS Access Key/);
  });

  fs.rmSync(newBtn, { force: true });
  check('proof-before-done — allow decorative ======= comment banner (no false positive)', () => {
    const res = runHook(PROOF_HOOK, {
      fullyIdle: true,
      terminationReason: 'NO_TOOL_CALL',
      workspacePaths: [tmpRepo],
      transcriptPath: writeTranscript,
    });
    assert.deepEqual(res, { decision: 'allow' });
  });

  // =====================================
  // PART C: session-bootstrap & context-rot-guard (2 smoke cases)
  // =====================================
  check('session-bootstrap — detects git branch via cwd fallback', () => {
    const res = runHook(BOOTSTRAP_HOOK, { workspacePaths: [], cwd: tmpRepo });
    assert.ok(Array.isArray(res.injectSteps) && res.injectSteps.length === 1);
    assert.match(res.injectSteps[0].systemMessage.systemMessage, /Git branch:/);
  });

  check('context-rot-guard — ignores invocationNum=1 and step=49', () => {
    assert.deepEqual(runHook(ROT_HOOK, { invocationNum: 1, initialNumSteps: 100, conversationId: 'smoke' }), {});
    assert.deepEqual(runHook(ROT_HOOK, { invocationNum: 0, initialNumSteps: 49, conversationId: 'smoke' }), {});
  });
} finally {
  fs.rmSync(tmpRepo, { recursive: true, force: true });
}

console.log(`\nALL ${passed}/24 HOOK TESTS PASSED!`);
