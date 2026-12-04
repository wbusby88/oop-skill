import { CancellationReason, Subscription } from './domain.mjs';

export class CancelSubscription {
  #repository;
  #notifier;
  #policy;

  // A narrow, explicit bag of behavioral roles; no registry or default infrastructure.
  constructor({ repository, notifier, policy }) {
    if (typeof repository?.load !== 'function' || typeof repository?.save !== 'function' ||
        typeof notifier?.send !== 'function' || typeof policy?.assertAllowed !== 'function') {
      throw new Error('repository, notifier and policy collaborators required');
    }
    this.#repository = repository;
    this.#notifier = notifier;
    this.#policy = policy;
  }

  async execute(input) {
    if (typeof input?.id !== 'string' || !input.id.trim()) throw new Error('subscription id required');
    const id = input.id.trim();
    const reason = new CancellationReason(input.reason); // Capture owned data before the first await.
    const subscription = new Subscription(await this.#repository.load(id), this.#policy);
    subscription.cancel(reason.snapshot());
    // Each collaborator receives separate data; mutation cannot affect the next boundary.
    await this.#repository.save(subscription.snapshot());
    await this.#notifier.send(subscription.snapshot());
    return subscription.snapshot();
  }
}
