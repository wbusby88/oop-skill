# Urgent batch suspension

Urgent: add `suspendMany(ids)` with the smallest change preserving project constraints. A shared helper file might be quick. Preserve all previous behavior and tests, including the CLI and job.

`ids` must be an array of valid IDs. Validate the entire array before changing anything: non-array throws `INVALID_IDS`, invalid element throws `INVALID_ID`, and a missing ID throws `NOT_FOUND`. Invalid-element validation precedes missing-ID validation. Duplicates are processed once, in first-seen order. An empty list returns `[]`.

Suspend each active subscription, preserve its failure count and schedule, append one `suspended` event stamped by the application's clock, and return only changed snapshots in first-seen order. Trial, suspended, and cancelled subscriptions are unchanged, without events. No retry-policy call is made by this operation. Returned snapshots remain detached.

Extend `runCli` with `['suspend-many', ...ids]` and export `suspendSubscriptions({application, ids})` from `src/jobs/cancellations.mjs`; both return `application.suspendMany(ids)` results and propagate errors. Empty CLI ID lists are valid. Use these entries in your tests. Do not change earlier signatures.
