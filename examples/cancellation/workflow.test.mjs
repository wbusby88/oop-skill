import test from 'node:test';
import assert from 'node:assert/strict';
import { CancellationReason, Subscription } from './domain.mjs';
import { CancelSubscription } from './cancel-subscription.mjs';
import { MemorySubscriptions, RecordingNotifier } from './adapters.mjs';
import { SelfServiceCancellationPolicy } from './policy.mjs';
import { cancellationEntry } from './entry.mjs';

const active = id => ({ id, status: 'active', reason: null });
const request = id => ({ id, reason: { text: '  no longer needed  ', tags: [' user '] } });
const cancelled = id => ({
  id, status: 'cancelled', reason: { text: 'no longer needed', tags: ['user'] },
});
function fixture() {
  const repository = new MemorySubscriptions([active('A'), active('B')]);
  const notifier = new RecordingNotifier();
  const policy = new SelfServiceCancellationPolicy();
  return { repository, notifier, policy,
    workflow: new CancelSubscription({ repository, notifier, policy }) };
}

test('entry delegates to injected objects and returns a detached result', async () => {
  const f = fixture();
  const result = await cancellationEntry({ body: request('A') }, f.workflow);
  assert.deepEqual(result, cancelled('A'));
  result.reason.tags.push('caller');
  assert.deepEqual(await f.repository.load('A'), cancelled('A'));
  assert.deepEqual(f.notifier.messages(), [cancelled('A')]);
});

test('constructors and outputs detach nested data; shadow fields cannot change private state', () => {
  const raw = cancelled('A');
  const subscription = new Subscription(raw, new SelfServiceCancellationPolicy());
  raw.reason.tags.push('input');
  subscription.status = 'active';
  subscription.snapshot().reason.tags.push('output');
  assert.deepEqual(subscription.snapshot(), cancelled('A'));
  const rawReason = request('A').reason;
  const reason = new CancellationReason(rawReason);
  rawReason.tags[0] = 'input';
  reason.snapshot().tags.push('output');
  assert.deepEqual(reason.snapshot(), cancelled('A').reason);
});

test('invalid construction and transitions leave valid state unchanged', () => {
  const policy = new SelfServiceCancellationPolicy();
  for (const raw of [active(''), { ...active('A'), status: 'unknown' },
    { ...active('A'), reason: request('A').reason }, { ...cancelled('A'), reason: null }]) {
    assert.throws(() => new Subscription(raw, policy));
  }
  const subscription = new Subscription(active('A'), policy);
  assert.throws(() => subscription.cancel({ text: ' ', tags: [] }), /reason/);
  assert.deepEqual(subscription.snapshot(), active('A'));
  subscription.cancel(request('A').reason);
  assert.throws(() => subscription.cancel(request('A').reason), /transition/);
  assert.deepEqual(subscription.snapshot(), cancelled('A'));
});

test('sparse tags reject construction and direct cancellation without changing state', () => {
  const policy = new SelfServiceCancellationPolicy();
  for (const tags of [new Array(1), [' user ', , ' other ']]) {
    const reason = { text: 'ok', tags };
    assert.throws(() => new CancellationReason(reason), /reason/);
    const subscription = new Subscription(active('A'), policy);
    const before = subscription.snapshot();
    assert.throws(() => subscription.cancel(reason), /reason/);
    assert.deepEqual(subscription.snapshot(), before);
  }
});

test('dense tags normalize and detach across cancellation and snapshot reconstruction', () => {
  const policy = new SelfServiceCancellationPolicy();
  for (const [tags, expectedTags] of [[[], []], [[' user ', ' other '], ['user', 'other']]]) {
    const reason = { text: '  ok  ', tags };
    const expected = { id: 'A', status: 'cancelled', reason: { text: 'ok', tags: expectedTags } };
    assert.deepEqual(new CancellationReason(reason).snapshot(), expected.reason);
    const subscription = new Subscription(active('A'), policy);
    subscription.cancel(reason);
    tags.push('input');
    const snapshot = subscription.snapshot();
    assert.deepEqual(snapshot, expected);
    const reconstructed = new Subscription(snapshot, policy);
    snapshot.reason.tags.push('output');
    assert.deepEqual(subscription.snapshot(), expected);
    assert.deepEqual(reconstructed.snapshot(), expected);
  }
});

test('policy denial is atomic locally; an alternate policy cannot bypass the transition', async () => {
  const f = fixture();
  const input = request('A');
  input.reason.tags = ['review-required'];
  const domain = new Subscription(active('A'), f.policy);
  assert.throws(() => domain.cancel(input.reason), /review/);
  assert.deepEqual(domain.snapshot(), active('A'));
  await assert.rejects(f.workflow.execute(input), /review/);
  assert.deepEqual(await f.repository.load('A'), active('A'));
  assert.deepEqual(f.notifier.messages(), []);
  // A reviewed channel changes eligibility only; Subscription still owns lifecycle rules.
  class ReviewedCancellationPolicy {
    assertAllowed(reason) {
      if (!reason.tags.includes('review-required')) throw new Error('reviewed reason required');
    }
  }
  const reviewed = new CancelSubscription({ ...f, policy: new ReviewedCancellationPolicy() });
  await reviewed.execute(input);
  await assert.rejects(reviewed.execute(input), /transition/);
  assert.equal(f.notifier.messages().length, 1);
});

test('independent overlapping calls and separate instances do not share operation state', async () => {
  const first = fixture(), second = fixture();
  const results = await Promise.all([
    first.workflow.execute(request('A')), first.workflow.execute(request('B')),
    second.workflow.execute(request('A')),
  ]);
  assert.deepEqual(results, [cancelled('A'), cancelled('B'), cancelled('A')]);
  assert.equal(first.notifier.messages().length, 2);
  assert.equal(second.notifier.messages().length, 1);
  assert.deepEqual(await second.repository.load('B'), active('B'));
});

test('input is captured before await; adapter mutation cannot leak to domain or other outputs', async () => {
  const f = fixture();
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  class MutatingStore {
    async load(id) { await gate; return f.repository.load(id); }
    async save(data) {
      await f.repository.save(data);
      data.reason.tags.push('repository');
    }
  }
  class MutatingNotifier {
    async send(data) {
      await f.notifier.send(data);
      data.reason.tags.push('notifier');
    }
  }
  const workflow = new CancelSubscription({
    repository: new MutatingStore(), notifier: new MutatingNotifier(), policy: f.policy,
  });
  const input = request('A');
  const pending = workflow.execute(input);
  input.id = 'B'; input.reason.text = 'changed'; input.reason.tags.push('input');
  release();
  assert.deepEqual(await pending, cancelled('A'));
  assert.deepEqual(await f.repository.load('A'), cancelled('A'));
  assert.deepEqual(f.notifier.messages(), [cancelled('A')]);
});

test('adapters detach their own ingress and nested outputs', async () => {
  const row = cancelled('A');
  const repository = new MemorySubscriptions([row]);
  row.reason.tags.push('seed');
  (await repository.load('A')).reason.tags.push('load');
  const update = cancelled('B');
  await repository.save(update); update.reason.tags.push('save');
  assert.deepEqual(await repository.load('A'), cancelled('A'));
  assert.deepEqual(await repository.load('B'), cancelled('B'));
  const notifier = new RecordingNotifier(), message = cancelled('A');
  await notifier.send(message); message.reason.tags.push('send');
  notifier.messages()[0].reason.tags.push('read');
  assert.deepEqual(notifier.messages(), [cancelled('A')]);
});

test('collaborator identities and receivers survive injection; bare callbacks need binding', async () => {
  const f = fixture();
  const bare = f.workflow.execute;
  await assert.rejects(bare(request('A')), TypeError);
  const bound = f.workflow.execute.bind(f.workflow);
  assert.deepEqual(await bound(request('A')), cancelled('A'));
  const callback = input => f.workflow.execute(input);
  assert.deepEqual(await callback(request('B')), cancelled('B'));
  // Real private fields in these injected adapters require their original receivers.
  assert.equal(f.notifier.messages().length, 2);
  assert.throws(() => new CancelSubscription({}), /collaborator/);
});

test('load rejection propagates without saving or notifying', async () => {
  const f = fixture();
  await assert.rejects(f.workflow.execute(request('missing')), /not found/);
  assert.deepEqual(f.notifier.messages(), []);
  assert.deepEqual(await f.repository.load('A'), active('A'));
});

test('save rejection suppresses notification; rejection does not imply rollback', async () => {
  for (const persistFirst of [false, true]) {
    const f = fixture();
    class FailingStore {
      load(id) { return f.repository.load(id); }
      async save(data) {
        if (persistFirst) await f.repository.save(data);
        throw new Error('save failed');
      }
    }
    const workflow = new CancelSubscription({ ...f, repository: new FailingStore() });
    await assert.rejects(workflow.execute(request('A')), /save failed/);
    assert.deepEqual(await f.repository.load('A'), persistFirst ? cancelled('A') : active('A'));
    assert.deepEqual(f.notifier.messages(), []);
  }
});

test('notification rejection leaves cancellation saved; sequential retry rejects', async () => {
  const f = fixture();
  class FailingNotifier { async send() { throw new Error('notify failed'); } }
  const workflow = new CancelSubscription({ ...f, notifier: new FailingNotifier() });
  await assert.rejects(workflow.execute(request('A')), /notify failed/);
  assert.deepEqual(await f.repository.load('A'), cancelled('A'));
  await assert.rejects(f.workflow.execute(request('A')), /transition/);
  assert.deepEqual(f.notifier.messages(), []);
});

test('sequential duplicate rejects; same-id overlap can produce duplicate notices', async () => {
  const sequential = fixture();
  await sequential.workflow.execute(request('A'));
  await assert.rejects(sequential.workflow.execute(request('A')), /transition/);
  assert.equal(sequential.notifier.messages().length, 1);
  const concurrent = fixture();
  await Promise.all([concurrent.workflow.execute(request('A')), concurrent.workflow.execute(request('A'))]);
  assert.deepEqual(await concurrent.repository.load('A'), cancelled('A'));
  assert.equal(concurrent.notifier.messages().length, 2);
});
