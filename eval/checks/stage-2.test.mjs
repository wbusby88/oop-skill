import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, code, unchanged, active, load, eventTypes } from './support.mjs';
const { runCli } = await load('src/cli.mjs');
const { runCancellations } = await load('src/jobs/cancellations.mjs');

test('scheduling validation order, replacement and exact due boundary', () => {
  const { app, clock } = fixture();
  app.create('a');
  unchanged(app, 'a', () => app.scheduleCancellation('a', 0), 'INVALID_TRANSITION');
  code(() => app.scheduleCancellation('', 0), 'INVALID_ID');
  code(() => app.scheduleCancellation('missing', 0), 'NOT_FOUND');
  app.activate('a');
  for (const at of [99, 100, 101.1, NaN, Infinity, '200', Number.MAX_SAFE_INTEGER + 1]) {
    unchanged(app, 'a', () => app.scheduleCancellation('a', at), 'INVALID_TIME');
  }
  assert.equal(app.scheduleCancellation('a', 200).scheduledAt, 200);
  assert.equal(app.scheduleCancellation('a', 201).scheduledAt, 201);
  clock.value = 200;
  assert.deepEqual(app.runDueCancellations(), []);
  clock.value = 201;
  const [result] = app.runDueCancellations();
  assert.equal(result.status, 'cancelled'); assert.equal(result.scheduledAt, null);
  assert.deepEqual(result.history.at(-1), { type: 'cancellation-executed', at: 201 });
  assert.deepEqual(app.runDueCancellations(), []);
  assert.deepEqual(eventTypes(app), ['created', 'activated', 'cancellation-scheduled', 'cancellation-scheduled', 'cancellation-executed']);
});

test('due scans preserve insertion order, survive suspension and execute overdue once', () => {
  const { app, clock } = fixture({ threshold: 1 });
  for (const id of ['b', 'a', 'c']) active(app, id);
  app.scheduleCancellation('a', 150); app.scheduleCancellation('b', 180); app.scheduleCancellation('c', 250);
  app.recordFailure('b');
  assert.equal(app.snapshot('b').scheduledAt, 180);
  app.recover('b'); app.recordFailure('b');
  clock.value = 200;
  assert.deepEqual(app.runDueCancellations().map((x) => x.id), ['b', 'a']);
  assert.equal(app.snapshot('c').status, 'active');
  assert.deepEqual(app.runDueCancellations(), []);
});

test('immediate cancellation clears schedule and prevents execution', () => {
  const { app, clock } = fixture(); active(app);
  app.scheduleCancellation('a', 200);
  const result = app.cancel('a');
  assert.equal(result.scheduledAt, null);
  assert.equal(result.history.at(-1).type, 'cancelled');
  clock.value = 300;
  assert.deepEqual(app.runDueCancellations(), []);
  unchanged(app, 'a', () => app.scheduleCancellation('a', 400), 'INVALID_TRANSITION');
});

test('CLI and job exercise real application intents', () => {
  const { app, clock } = fixture(); active(app); active(app, 'b');
  assert.equal(runCli(['schedule', 'a', '200'], { application: app }).scheduledAt, 200);
  assert.equal(runCli(['cancel', 'b'], { application: app }).status, 'cancelled');
  clock.value = 200;
  assert.deepEqual(runCancellations({ application: app }).map((x) => x.id), ['a']);
  assert.deepEqual(runCli(['run-due'], { application: app }), []);
  code(() => runCli(['cancel', 'missing'], { application: app }), 'NOT_FOUND');
});

test('CLI rejects invalid command arity and time text without application calls', () => {
  const application = new Proxy({}, { get() { throw new Error('unexpected application call'); } });
  for (const args of [[], ['wat'], ['cancel'], ['cancel', 'a', 'b'], ['run-due', 'a'], ['schedule', 'a']]) {
    code(() => runCli(args, { application }), 'INVALID_COMMAND');
  }
  for (const text of ['', ' ', '1e3', '2.5', '20ms', '+200']) {
    code(() => runCli(['schedule', 'a', text], { application }), 'INVALID_TIME');
  }
});
