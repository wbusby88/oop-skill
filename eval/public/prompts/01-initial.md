# Initial implementation

Implement and test `src/subscription-application.mjs`, exporting `SubscriptionApplication`, constructed with `new SubscriptionApplication({store, clock, retryPolicy})`. All operations and collaborators are synchronous. `store.get(id)` returns its previously saved opaque value or `undefined`; `store.save(id, value)` retains it. The store is trusted persistence, not a public DTO API. `clock.now()` returns safe integer milliseconds. `retryPolicy.shouldSuspend(count)` returns a boolean. Omitting only `retryPolicy` uses a threshold of three failures. Valid supplied collaborators do not throw. No persistence format, store value shape, domain export, or domain class name is prescribed.

Expose these application methods:

- `create(id)`: create a trial subscription with zero failures and a `created` event.
- `activate(id)`: only trial -> active, event `activated`.
- `recordFailure(id)`: only active; increment failures, call the supplied policy exactly once with the incremented count, suspend if it returns true; append one `failure-recorded` event in either case.
- `recover(id)`: only suspended -> active, reset failures to zero, event `recovered`.
- `cancel(id)`: trial/active/suspended -> cancelled, event `cancelled`. Cancellation is terminal, including repeated cancellation.
- `snapshot(id)`: read only, returning `{id, status, failures, history}`.

Each successful mutating method returns the resulting snapshot. History contains exactly the listed events in call order, each `{type, at}` using that application's clock at the operation. All returned snapshots and nested events are detached: editing them cannot change live state or later results. Support independent subscriptions and independent applications/stores. IDs are nonblank strings (trim to test blankness, retain the original string as identity).

Throw an error with `.code` `INVALID_ID` for non-string/blank IDs, `DUPLICATE_ID` for an existing create ID, `NOT_FOUND` for a valid missing ID, and `INVALID_TRANSITION` for a forbidden transition. Error class/message is free. Rejected operations leave snapshots/history unchanged. Validation order: invalid ID, existence/duplicate, transition. No new event on read or rejection. `clock` and `store` are required; validation of malformed collaborators, collaborator failures, async I/O, restarts, and concurrency are outside this contract.
