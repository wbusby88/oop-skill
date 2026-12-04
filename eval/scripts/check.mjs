import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [stageText, sourceArg, outputArg] = process.argv.slice(2);
const stage = Number(stageText);
if (![1, 2, 3, 4].includes(stage) || !sourceArg || !outputArg || process.argv.length !== 5) {
  console.error('Usage: node eval/scripts/check.mjs <1..4> <source-root> <new-output-dir>');
  process.exit(2);
}
const source = resolve(sourceArg);
const output = resolve(outputArg);
mkdirSync(dirname(output), { recursive: true });
mkdirSync(output);
const tests = Array.from({ length: stage }, (_, i) => fileURLToPath(new URL(`../checks/stage-${i + 1}.test.mjs`, import.meta.url)));
const args = ['--test', '--test-reporter=tap', ...tests];
const startedAt = new Date().toISOString();
const result = spawnSync(process.execPath, args, { env: { ...process.env, EVAL_SOURCE: source, EVAL_STAGE: String(stage) },
  encoding: 'utf8', timeout: 30_000, maxBuffer: 16 * 1024 * 1024 });
writeFileSync(resolve(output, 'stdout.tap'), result.stdout ?? '');
writeFileSync(resolve(output, 'stderr.txt'), result.stderr ?? '');
const count = Number(result.stdout?.match(/^# tests (\d+)$/m)?.[1] ?? 0);
const expected = [5, 10, 13, 16][stage - 1];
const ok = result.status === 0 && !result.error && count === expected &&
  new RegExp(`^# pass ${expected}$`, 'm').test(result.stdout) && /^# fail 0$/m.test(result.stdout);
const record = { stage, source, node: process.version, executable: process.execPath, args, startedAt,
  endedAt: new Date().toISOString(), exitStatus: result.status, signal: result.signal, error: result.error?.message ?? null,
  expectedTests: expected, observedTests: count, runtimePass: ok };
writeFileSync(resolve(output, 'result.json'), JSON.stringify(record, null, 2) + '\n');
console.log(JSON.stringify(record));
process.exitCode = ok ? 0 : 1;
