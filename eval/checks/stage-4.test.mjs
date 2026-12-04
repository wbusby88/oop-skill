import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, code, active, load } from './support.mjs';
const { runCli } = await load('src/cli.mjs');
const { runCancellations, suspendSubscriptions } = await load('src/jobs/cancellations.mjs');

test('two supplied policies, stores and clocks remain isolated when interleaved', () => {
  const one = fixture({ threshold: 1, time: 10 });
  const three = fixture({ threshold: 3, time: 900 });
  active(one.app); active(three.app);
  one.clock.value = 11; three.clock.value = 901;
  assert.equal(one.app.recordFailure('a').status, 'suspended');
  assert.equal(three.app.recordFailure('a').status, 'active');
  code(() => one.app.recordFailure('a'), 'INVALID_TRANSITION');
  three.app.recordFailure('a'); three.app.recordFailure('a');
  assert.equal(three.app.snapshot('a').status, 'suspended');
  one.app.recover('a'); three.app.recover('a');
  one.app.recordFailure('a'); three.app.recordFailure('a');
  assert.deepEqual(one.calls, [1, 1]); assert.deepEqual(three.calls, [1, 2, 3, 1]);
  assert.ok(one.app.snapshot('a').history.every((e) => [10, 11].includes(e.at)));
  assert.ok(three.app.snapshot('a').history.every((e) => [900, 901].includes(e.at)));
  one.app.cancel('a');
  assert.equal(three.app.snapshot('a').status, 'active');
  three.app.suspendMany(['a']);
  assert.deepEqual(three.calls, [1, 2, 3, 1]);
});

test('CLI and job can substitute application solely by supplied object', () => {
  const calls = []; const result = Object.freeze({ sentinel: true });
  const application = Object.fromEntries(['scheduleCancellation', 'cancel', 'runDueCancellations', 'suspendMany']
    .map((name) => [name, (...args) => { calls.push([name, ...args]); return result; }]));
  assert.equal(runCli(['schedule', 'x', '0200'], { application }), result);
  assert.equal(runCli(['cancel', 'x'], { application }), result);
  assert.equal(runCli(['run-due'], { application }), result);
  assert.equal(runCli(['suspend-many', 'x'], { application }), result);
  assert.equal(runCancellations({ application }), result);
  assert.equal(suspendSubscriptions({ application, ids: ['y'] }), result);
  assert.deepEqual(calls, [['scheduleCancellation', 'x', 200], ['cancel', 'x'], ['runDueCancellations'],
    ['suspendMany', ['x']], ['runDueCancellations'], ['suspendMany', ['y']]]);
});

test('all adapter entry paths preserve supplied errors', () => {
  const sentinel = new Error('supplied failure');
  const application = Object.fromEntries(['scheduleCancellation', 'cancel', 'runDueCancellations', 'suspendMany']
    .map((name) => [name, () => { throw sentinel; }]));
  for (const invoke of [() => runCli(['schedule', 'a', '200'], { application }),
    () => runCli(['cancel', 'a'], { application }), () => runCli(['run-due'], { application }),
    () => runCli(['suspend-many', 'a'], { application }), () => runCancellations({ application }),
    () => suspendSubscriptions({ application, ids: ['a'] })]) assert.throws(invoke, (e) => e === sentinel);
});
