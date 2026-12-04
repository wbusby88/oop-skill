import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { copyTree, manifest, json, hash } from './files.mjs';

const kit = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(process.argv[2] ?? 'eval/evidence/self-check');
mkdirSync(output);
const records = [];
function run(name, script, args, expectedExit) {
  const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', timeout: 60_000 });
  writeFileSync(join(output, `${name}.stdout.txt`), result.stdout ?? '');
  writeFileSync(join(output, `${name}.stderr.txt`), result.stderr ?? '');
  records.push({ name, executable: process.execPath, args: [script, ...args], exitStatus: result.status,
    signal: result.signal, error: result.error?.message ?? null, expectedExit });
  assert.equal(result.error, undefined, name);
  assert.equal(result.status, expectedExit, `${name}: ${result.stderr}`);
  return result;
}
const checker = join(kit, 'scripts/check.mjs');
const passing = join(kit, 'calibration/pass');
for (const stage of [1, 2, 3, 4]) run(`pass-${stage}`, checker, [String(stage), passing, join(output, `pass-${stage}`)], 0);

// Each mutation is a public-contract defect, not a candidate architecture example.
const appPath = 'src/subscription-application.mjs';
const mutants = [
  { name: 'terminal', stage: 1, file: appPath,
    from: "if (this.#status === 'cancelled') fail('INVALID_TRANSITION');", to: '' },
  { name: 'alias', stage: 1, file: appPath,
    from: 'this.#history.map((event) => ({ ...event }))', to: 'this.#history' },
  { name: 'due-boundary', stage: 2, file: appPath,
    from: 'this.#scheduledAt > now', to: 'this.#scheduledAt >= now' },
  { name: 'batch-precedence', stage: 3, file: appPath, from: 'ids.forEach(validId);', to: '' },
  { name: 'policy', stage: 4, file: appPath,
    from: 'this.#policy = retryPolicy;', to: 'this.#policy = { shouldSuspend: (count) => count >= 3 };' },
  { name: 'job-bypass', stage: 2, file: 'src/jobs/cancellations.mjs',
    from: 'return application.runDueCancellations();', to: 'return [];' }
];
for (const mutant of mutants) {
  const source = join(output, `broken-${mutant.name}`);
  copyTree(passing, source);
  const target = join(source, mutant.file); const original = readFileSync(target, 'utf8');
  assert.equal(original.split(mutant.from).length, 2, `unique mutation anchor: ${mutant.name}`);
  writeFileSync(target, original.replace(mutant.from, mutant.to));
  run(mutant.name, checker, [String(mutant.stage), source, join(output, `failure-${mutant.name}`)], 1);
  const result = JSON.parse(readFileSync(join(output, `failure-${mutant.name}/result.json`)));
  assert.equal(result.runtimePass, false); assert.equal(result.exitStatus, 1);
}
const empty = join(output, 'wrong-source'); mkdirSync(empty);
run('wrong-source', checker, ['1', empty, join(output, 'failure-wrong-source')], 1);
const zeroKit = join(output, 'zero-kit');
copyTree(join(kit, 'scripts'), join(zeroKit, 'scripts'));
copyTree(join(kit, 'checks'), join(zeroKit, 'checks'));
writeFileSync(join(zeroKit, 'checks/stage-1.test.mjs'), '');
run('zero-tests', join(zeroKit, 'scripts/check.mjs'), ['1', passing, join(output, 'failure-zero-tests')], 1);
const zero = JSON.parse(readFileSync(join(output, 'failure-zero-tests/result.json')));
assert.equal(zero.exitStatus, 0); assert.equal(zero.runtimePass, false);
assert.notEqual(zero.observedTests, zero.expectedTests);

for (const stage of [1, 2, 3, 4]) {
  const packet = run(`packet-${stage}`, join(kit, 'scripts/packet.mjs'), [String(stage)], 0).stdout;
  const charter = readFileSync(join(kit, 'public/charter.md'), 'utf8');
  assert.ok(packet.includes(charter));
  if (stage === 1) assert.ok(!packet.includes('scheduleCancellation'));
  if (stage <= 2) assert.ok(!packet.includes('suspendMany'));
}
const packetPath = join(output, 'packet-4.stdout.txt');
const metadata = JSON.parse(readFileSync(join(kit, 'metadata.example.json')));
metadata.trial = 'calibration-only'; metadata.arm = 'none';
metadata.model = { requested: 'none: no model invoked', served: 'none' };
json(join(output, 'calibration-metadata.json'), metadata);
const controlRecords = join(output, 'calibration-records'); mkdirSync(controlRecords);
writeFileSync(join(controlRecords, 'note.txt'), 'Calibration only. No agent/controller/session was invoked.\n');
for (const [name, source, expected] of [['retained-pass', passing, 0],
  ['retained-failure', join(output, 'broken-policy'), 1]]) {
  const archive = join(output, name);
  run(name, join(kit, 'scripts/retain.mjs'), ['4', source, join(kit, 'baseline'), packetPath,
    join(output, 'calibration-metadata.json'), controlRecords, archive], expected);
  const inventory = JSON.parse(readFileSync(join(archive, 'manifest.json')));
  assert.deepEqual(inventory.files, manifest(archive).filter((e) => e.path !== 'manifest.json'));
  assert.deepEqual(manifest(join(archive, 'source')), manifest(source));
  const result = JSON.parse(readFileSync(join(archive, 'runtime/result.json')));
  assert.equal(result.runtimePass, expected === 0);
  run(`${name}-replay`, join(archive, 'kit/scripts/check.mjs'), ['4', join(archive, 'source'),
    join(output, `${name}-replay`)], expected);
}
json(join(output, 'summary.json'), { calibrationOnly: true, node: process.version, records, mutants,
  checks: manifest(join(kit, 'checks')), packet4Sha256: hash(readFileSync(packetPath)),
  result: 'all expected pass and failure statuses observed; no agent trials' });
console.log(JSON.stringify({ selfCheck: 'pass', commands: records.length, output, node: process.version }));
