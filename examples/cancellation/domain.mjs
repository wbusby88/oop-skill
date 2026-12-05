export class CancellationReason {
  #text;
  #tags;

  constructor(raw) {
    if (!raw || typeof raw.text !== 'string' || !raw.text.trim() ||
        !Array.isArray(raw.tags) || [...raw.tags].some(tag => typeof tag !== 'string' || !tag.trim())) {
      throw new Error('invalid cancellation reason');
    }
    this.#text = raw.text.trim();
    this.#tags = raw.tags.map(tag => tag.trim());
  }

  snapshot() { return { text: this.#text, tags: [...this.#tags] }; }
}

export class Subscription {
  #id;
  #status;
  #reason;
  #policy;

  constructor(raw, policy) {
    if (!raw || typeof raw.id !== 'string' || !raw.id.trim() ||
        !['active', 'cancelled'].includes(raw.status) ||
        (raw.status === 'active' && raw.reason !== null)) {
      throw new Error('invalid subscription');
    }
    if (typeof policy?.assertAllowed !== 'function') throw new Error('policy collaborator required');
    this.#id = raw.id.trim();
    this.#status = raw.status;
    this.#reason = raw.status === 'cancelled' ? new CancellationReason(raw.reason) : null;
    this.#policy = policy;
  }

  cancel(rawReason) {
    if (this.#status !== 'active') throw new Error('invalid cancellation transition');
    const reason = new CancellationReason(rawReason);
    this.#policy.assertAllowed(reason.snapshot());
    // Validate and consult the synchronous policy before committing either field.
    this.#reason = reason;
    this.#status = 'cancelled';
  }

  snapshot() {
    return { id: this.#id, status: this.#status, reason: this.#reason?.snapshot() ?? null };
  }
}
