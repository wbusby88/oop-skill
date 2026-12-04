import { MemorySubscriptions, RecordingNotifier } from './adapters.mjs';
import { SelfServiceCancellationPolicy } from './policy.mjs';
import { CancelSubscription } from './cancel-subscription.mjs';
import { cancellationEntry } from './entry.mjs';

// Composition root: explicit concrete choices next to the program entry.
const repository = new MemorySubscriptions([{ id: 'demo', status: 'active', reason: null }]);
const notifier = new RecordingNotifier();
const policy = new SelfServiceCancellationPolicy();
const workflow = new CancelSubscription({ repository, notifier, policy });
const handler = request => cancellationEntry(request, workflow); // Retains the receiver.

const result = await handler({ body: {
  id: 'demo', reason: { text: 'no longer needed', tags: ['user'] },
} });
console.log(JSON.stringify({ result, notifications: notifier.messages() }, null, 2));
