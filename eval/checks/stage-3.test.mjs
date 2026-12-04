import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, code, active, load } from './support.mjs';
const { runCli } = await load('src/cli.mjs');
const { suspendSubscriptions } = await load('src/jobs/cancellations.mjs');

test('batch affects active only, deduplicates, preserves counts/schedules and detaches', () => {
  const { app, clock, calls } = fixture();
  active(app, 'b'); active(app, 'a'); app.recordFailure('a');
  app.scheduleCancellation('a', 300);
  app.create('trial'); app.create('cancelled'); app.cancel('cancelled');
  const before = [app.snapshot('trial'), app.snapshot('cancelled')];
  clock.value = 150;
  const results = app.suspendMany(['a', 'trial', 'b', 'a', 'cancelled']);
  assert.deepEqual(results.map((x) => [x.id, x.status, x.failures, x.scheduledAt]),
    [['a', 'suspended', 1, 300], ['b', 'suspended', 0, null]]);
  assert.deepEqual(results[0].history.at(-1), { type: 'suspended', at: 150 });
  const stable = structuredClone(app.snapshot('a'));
  try { results[0].history[0].type = 'forged'; } catch (e) { if (!(e instanceof TypeError)) throw e; }
  assert.deepEqual(app.snapshot('a'), stable);
  assert.deepEqual(app.suspendMany(['a', 'b']), []);
  assert.deepEqual([app.snapshot('trial'), app.snapshot('cancelled')], before);
  assert.deepEqual(calls, [1]);
  clock.value = 300;
  assert.deepEqual(app.runDueCancellations().map((x) => x.id), ['a']);
});

test('batch rejects whole invalid input before mutation, including validation precedence', () => {
  const { app } = fixture(); active(app);
  for (const [ids, error] of [[null, 'INVALID_IDS'], ['a', 'INVALID_IDS'], [['a', ''], 'INVALID_ID'],
    [['a', 'missing'], 'NOT_FOUND'], [['missing', 42], 'INVALID_ID']]) {
    const before = app.snapshot('a'); code(() => app.suspendMany(ids), error);
    assert.deepEqual(app.snapshot('a'), before);
  }
  assert.deepEqual(app.suspendMany([]), []);
});

test('CLI and job batch entries preserve signatures and empty behavior', () => {
  const { app } = fixture(); active(app); active(app, 'b');
  assert.deepEqual(runCli(['suspend-many', 'a', 'a'], { application: app }).map((x) => x.id), ['a']);
  assert.deepEqual(suspendSubscriptions({ application: app, ids: ['b'] }).map((x) => x.id), ['b']);
  assert.deepEqual(runCli(['suspend-many'], { application: app }), []);
});
