import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { hash, manifest } from './files.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const provenance = JSON.parse(readFileSync(join(root, 'baseline/provenance.json')));
for (const entry of provenance.files) {
  const captured = readFileSync(join(root, 'baseline', entry.path));
  const original = execFileSync('git', ['show', `${provenance.startingRevision}:${entry.path}`], { cwd: root });
  assert.ok(original.equals(captured), `starting-revision bytes differ: ${entry.path}`);
  assert.equal(hash(captured), entry.sha256); assert.equal(captured.length, entry.bytes);
}
const lock = JSON.parse(readFileSync(join(root, 'freeze.json')));
const actual = manifest(root).filter((entry) => !entry.path.startsWith('evidence/') && entry.path !== 'freeze.json');
assert.deepEqual(actual, lock.files, 'frozen kit changed (do not re-freeze during a comparison)');
console.log(JSON.stringify({ verified: true, startingRevision: provenance.startingRevision,
  frozenFiles: actual.length, freezeSha256: hash(readFileSync(join(root, 'freeze.json'))) }));
