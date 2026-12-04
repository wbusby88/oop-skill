import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, code, unchanged, active, eventTypes } from './support.mjs';

test('creation, return snapshots, exact events and independent identities', () => {
  const { app, clock } = fixture();
  const initial = app.create(' a ');
  const { id, status, failures, history } = initial;
  assert.deepEqual({ id, status, failures, history,
    ...(Number(process.env.EVAL_STAGE) >= 2 ? { scheduledAt: initial.scheduledAt } : {}) },
    { id: ' a ', status: 'trial', failures: 0, history: [{ type: 'created', at: 100 }],
    ...(Number(process.env.EVAL_STAGE) >= 2 ? { scheduledAt: null } : {}) });
  clock.value = 101;
  assert.equal(app.activate(' a ').status, 'active');
  app.create('a');
  assert.equal(app.snapshot('a').status, 'trial');
  assert.deepEqual(app.snapshot(' a ').history, [{ type: 'created', at: 100 }, { type: 'activated', at: 101 }]);
});

test('default threshold, recovery reset and terminal cancellation', () => {
  const { app } = fixture({ policy: false });
  active(app);
  assert.equal(app.recordFailure('a').status, 'active');
  assert.equal(app.recordFailure('a').status, 'active');
  assert.equal(app.recordFailure('a').status, 'suspended');
  assert.equal(app.recover('a').failures, 0);
  assert.equal(app.recordFailure('a').failures, 1);
  assert.equal(app.cancel('a').status, 'cancelled');
  for (const method of ['activate', 'recordFailure', 'recover', 'cancel']) {
    unchanged(app, 'a', () => app[method]('a'), 'INVALID_TRANSITION');
  }
  assert.deepEqual(eventTypes(app), ['created', 'activated', 'failure-recorded', 'failure-recorded',
    'failure-recorded', 'recovered', 'failure-recorded', 'cancelled']);
});

test('all forbidden single transitions preserve state', () => {
  const forbidden = { trial: ['recordFailure', 'recover'], active: ['activate', 'recover'], suspended: ['activate', 'recordFailure'] };
  for (const [state, methods] of Object.entries(forbidden)) {
    const { app } = fixture({ threshold: 1 });
    app.create('a');
    if (state !== 'trial') app.activate('a');
    if (state === 'suspended') app.recordFailure('a');
    for (const method of methods) unchanged(app, 'a', () => app[method]('a'), 'INVALID_TRANSITION');
    assert.equal(app.cancel('a').status, 'cancelled');
  }
});

test('ID errors and duplicate rejection are explicit and nonmutating', () => {
  const { app } = fixture();
  app.create('a');
  unchanged(app, 'a', () => app.create('a'), 'DUPLICATE_ID');
  for (const method of ['create', 'activate', 'recordFailure', 'recover', 'cancel', 'snapshot']) {
    for (const id of ['', '  ', null, 42, undefined]) code(() => app[method](id), 'INVALID_ID');
    if (method !== 'create') code(() => app[method]('missing'), 'NOT_FOUND');
  }
});

test('every returned snapshot and nested event is detached', () => {
  const { app } = fixture();
  const results = [app.create('a'), app.activate('a'), app.recordFailure('a'), app.snapshot('a')];
  const before = structuredClone(app.snapshot('a'));
  for (const result of results) {
    // Frozen DTOs are allowed too: failed writes are harmless.
    for (const mutate of [() => { result.status = 'cancelled'; }, () => { result.history[0].at = -1; },
      () => { result.history.push({ type: 'forged', at: 0 }); }]) {
      try { mutate(); } catch (e) { if (!(e instanceof TypeError)) throw e; }
    }
  }
  assert.deepEqual(app.snapshot('a'), before);
  app.create('b'); app.activate('b'); app.cancel('b');
  assert.deepEqual(app.snapshot('a'), before);
});
