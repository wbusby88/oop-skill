import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { copyTree, manifest, hash, json } from './files.mjs';

const [stageText, sourceArg, packageArg, packetArg, metadataArg, recordsArg, outputArg] = process.argv.slice(2);
const stage = Number(stageText);
if (![1, 2, 3, 4].includes(stage) || !outputArg || process.argv.length !== 9) {
  console.error('Usage: node eval/scripts/retain.mjs <1..4> <source> <package> <delivered-packet> <metadata.json> <records-root> <new-archive>');
  process.exit(2);
}
const output = resolve(outputArg);
const metadata = JSON.parse(readFileSync(metadataArg));
for (const field of ['trial', 'arm', 'model', 'settings', 'controller', 'runtime', 'session', 'agentOutcome', 'usage', 'interventions', 'loadedFiles']) {
  assert.ok(Object.hasOwn(metadata, field), `record ${field} (use explicit unknown/unsupported when unexposed)`);
}
assert.equal(typeof metadata.model, 'object');
for (const field of ['requested', 'served']) assert.ok(Object.hasOwn(metadata.model, field), `model.${field} required`);
mkdirSync(output);
const sourceBefore = manifest(resolve(sourceArg));
const packageBefore = manifest(resolve(packageArg));
copyTree(sourceArg, join(output, 'source'));
copyTree(packageArg, join(output, 'instruction-package'));
copyTree(recordsArg, join(output, 'controller-records'));
assert.deepEqual(manifest(join(output, 'source')), sourceBefore, 'source copy mismatch');
assert.deepEqual(manifest(join(output, 'instruction-package')), packageBefore, 'package copy mismatch');
const kit = fileURLToPath(new URL('../', import.meta.url));
copyTree(join(kit, 'checks'), join(output, 'kit/checks'));
copyTree(join(kit, 'scripts'), join(output, 'kit/scripts'));
// Preserve actual packet bytes, not a reconstructed later prompt.
const packet = readFileSync(packetArg);
writeFileSync(join(output, 'delivered-packet.md'), packet);
writeFileSync(join(output, 'kit-freeze.json'), readFileSync(join(kit, 'freeze.json')));
json(join(output, 'metadata.json'), { ...metadata, stage, retainedAt: new Date().toISOString(),
  retentionNode: process.version, retentionExecutable: process.execPath, platform: process.platform, arch: process.arch,
  excludedNames: ['.git'], packetSha256: hash(packet), sourceBefore, packageBefore });
const check = spawnSync(process.execPath, [join(output, 'kit/scripts/check.mjs'), String(stage),
  join(output, 'source'), join(output, 'runtime')], { encoding: 'utf8', timeout: 35_000 });
writeFileSync(join(output, 'check-command.stdout.txt'), check.stdout ?? '');
writeFileSync(join(output, 'check-command.stderr.txt'), check.stderr ?? '');
const sourceUnchanged = JSON.stringify(sourceBefore) === JSON.stringify(manifest(join(output, 'source')));
json(join(output, 'retention.json'), { stage, checkExitStatus: check.status, signal: check.signal,
  error: check.error?.message ?? null, sourceUnchanged, complete: !check.error,
  runtimePass: check.status === 0 && sourceUnchanged && !check.error });
// Write last: this inventory includes source, agent tests, checks, output, and metadata bytes.
json(join(output, 'manifest.json'), { files: manifest(output) });
console.log(JSON.stringify({ archive: output, manifestSha256: hash(readFileSync(join(output, 'manifest.json'))),
  checkExitStatus: check.status, sourceUnchanged }));
process.exitCode = check.status === 0 && sourceUnchanged && !check.error ? 0 : 1;
