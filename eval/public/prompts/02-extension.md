# Cross-file feature extension

Preserve the previous contract and tests. Add `scheduleCancellation(id, at)` and `runDueCancellations()` to the application. The supplied store now also supports `ids()`, returning all saved IDs in insertion order. Previously valid callers need no new constructor arguments; only due scanning uses `ids()`.

Only active subscriptions may schedule. `at` must be a safe integer strictly greater than `clock.now()`. Validate ID/existence/transition before time; invalid time throws `.code = 'INVALID_TIME'`. Successful scheduling sets/replaces a schedule and appends `cancellation-scheduled` at the current time; return a snapshot. Add `scheduledAt` (integer or `null`) to every snapshot, initially null. Rejected operations are unchanged.

`runDueCancellations()` scans store insertion order, cancels every scheduled subscription whose `scheduledAt <= now`, appends one `cancellation-executed` event stamped with execution time, clears the schedule, and returns only those changed snapshots in scan order. Before due time it returns `[]`; repeated scans do nothing. Schedules survive automatic suspension and recovery. Immediate `cancel` clears a schedule, keeps its `cancelled` event, and prevents later execution. Each operation observes a stable supplied clock; there is no wall-clock waiting.

Add these importable entry modules; no shell bootstrap, printing, file storage, process exit, or real framework is required:

- `src/cli.mjs` exports `runCli(args, {application})`. `['schedule', id, atText]` converts decimal integer text (optional leading minus, digits only) to a number and invokes scheduling; `['cancel', id]` invokes cancel; `['run-due']` invokes due scanning. Return the application's result and propagate its errors. Invalid schedule text throws `INVALID_TIME`. Unknown commands/wrong argument counts throw `INVALID_COMMAND`, without application calls.
- `src/jobs/cancellations.mjs` exports `runCancellations({application})`, returning the supplied application's due-scan result and propagating errors.

Use the same public application intent paths through these entries. Test the application, CLI, and job, including time boundaries and preservation of prior behavior. No new constructor shape or prescribed internal architecture is introduced by these paths.
