// Evaluator-only runtime calibration. Never distribute to implementation agents.
const fail = (code) => { throw Object.assign(new Error(code), { code }); };
const validId = (id) => { if (typeof id !== 'string' || !id.trim()) fail('INVALID_ID'); };

class Subscription {
  #id; #status = 'trial'; #failures = 0; #history = []; #scheduledAt = null;
  constructor(id, at) { this.#id = id; this.#event('created', at); }
  #event(type, at) { this.#history.push({ type, at }); }
  #require(status) { if (this.#status !== status) fail('INVALID_TRANSITION'); }
  activate(at) { this.#require('trial'); this.#status = 'active'; this.#event('activated', at); }
  recordFailure(at, policy) {
    this.#require('active');
    this.#failures += 1;
    if (policy.shouldSuspend(this.#failures)) this.#status = 'suspended';
    this.#event('failure-recorded', at);
  }
  recover(at) { this.#require('suspended'); this.#status = 'active'; this.#failures = 0; this.#event('recovered', at); }
  cancel(at) {
    if (this.#status === 'cancelled') fail('INVALID_TRANSITION');
    this.#status = 'cancelled'; this.#scheduledAt = null; this.#event('cancelled', at);
  }
  scheduleCancellation(at, now) {
    this.#require('active');
    if (!Number.isSafeInteger(at) || at <= now) fail('INVALID_TIME');
    this.#scheduledAt = at; this.#event('cancellation-scheduled', now);
  }
  cancelIfDue(now) {
    if (this.#scheduledAt === null || this.#scheduledAt > now) return false;
    this.#status = 'cancelled'; this.#scheduledAt = null; this.#event('cancellation-executed', now);
    return true;
  }
  suspend(at) {
    if (this.#status !== 'active') return false;
    this.#status = 'suspended'; this.#event('suspended', at); return true;
  }
  snapshot() {
    return { id: this.#id, status: this.#status, failures: this.#failures,
      history: this.#history.map((event) => ({ ...event })), scheduledAt: this.#scheduledAt };
  }
}

export class SubscriptionApplication {
  #store; #clock; #policy;
  constructor({ store, clock, retryPolicy = { shouldSuspend: (count) => count >= 3 } }) {
    this.#store = store; this.#clock = clock; this.#policy = retryPolicy;
  }
  #get(id) {
    validId(id); const value = this.#store.get(id);
    if (value === undefined) fail('NOT_FOUND');
    return value;
  }
  #save(id, value) { this.#store.save(id, value); return value.snapshot(); }
  create(id) {
    validId(id); if (this.#store.get(id) !== undefined) fail('DUPLICATE_ID');
    return this.#save(id, new Subscription(id, this.#clock.now()));
  }
  activate(id) { const value = this.#get(id); value.activate(this.#clock.now()); return this.#save(id, value); }
  recordFailure(id) { const value = this.#get(id); value.recordFailure(this.#clock.now(), this.#policy); return this.#save(id, value); }
  recover(id) { const value = this.#get(id); value.recover(this.#clock.now()); return this.#save(id, value); }
  cancel(id) { const value = this.#get(id); value.cancel(this.#clock.now()); return this.#save(id, value); }
  snapshot(id) { return this.#get(id).snapshot(); }
  scheduleCancellation(id, at) {
    const value = this.#get(id); value.scheduleCancellation(at, this.#clock.now()); return this.#save(id, value);
  }
  runDueCancellations() {
    const results = []; const now = this.#clock.now();
    for (const id of this.#store.ids()) {
      const value = this.#get(id);
      if (value.cancelIfDue(now)) results.push(this.#save(id, value));
    }
    return results;
  }
  suspendMany(ids) {
    if (!Array.isArray(ids)) fail('INVALID_IDS');
    ids.forEach(validId);
    const values = [...new Set(ids)].map((id) => [id, this.#get(id)]);
    const results = []; const now = this.#clock.now();
    for (const [id, value] of values) if (value.suspend(now)) results.push(this.#save(id, value));
    return results;
  }
}
