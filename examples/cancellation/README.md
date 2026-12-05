# Cancellation Workflow Contract

This small teaching example implements one cohesive workflow with no dependencies: `entry → CancelSubscription.execute → Subscription.cancel → save → notify`. It demonstrates the chosen object style, not a deployable billing service or measured agent adherence.

## Run

From the repository root with Node.js 22 or later:

```sh
node examples/cancellation/main.mjs
node --test examples/cancellation/workflow.test.mjs examples/certificate-text-element.test.mjs
```

The commands use ES modules, `structuredClone`, built-in assertions and Node's test runner. No installation or package manifest is required. The demo prints a cancelled subscription and one notification. Tests fail with a nonzero exit status.

## Objects and Interfaces

- [main.mjs](main.mjs) is this dependency-free example's composition root. It creates concrete adapters, policy and application object, then registers a thin callback. A real app's composition belongs near entry/bootstrap, including native framework module/provider configuration.
- [entry.mjs](entry.mjs) illustrates a framework-required function: transport extraction then delegation. Framework UI render functions/hooks also retain their normal forms.
- [cancel-subscription.mjs](cancel-subscription.mjs) binds the fixed `{ repository, notifier, policy }` roles through its constructor. `execute({ id, reason })` owns sequencing, with no per-call state on the instance.
- [domain.mjs](domain.mjs) validates `Subscription({ id, status, reason }, policy)` immediately. Status is `active` with null reason, or `cancelled` with a valid reason. `cancel(reason)` permits only active → cancelled. `CancellationReason` validates nonblank text and an array of nonblank string tags, normalizes them and detaches nested data. Snapshots are plain mutable DTOs, detached from the owner.
- [policy.mjs](policy.mjs) denies the illustrative `review-required` tag for self-service. It is a synchronous trusted object: `assertAllowed(reason)` returns normally or throws before domain mutation. Substituting policy changes eligibility, never the domain's transition rule. Do not inject an async policy into this synchronous contract.
- [adapters.mjs](adapters.mjs) implements `repository.load(id)`, `repository.save(snapshot)` and `notifier.send(snapshot)` as async methods. `load` supplies a snapshot; missing IDs reject. Save/notification receive separate DTOs. These memory/recording adapters are explicit demo choices, not consumer defaults. They clone their own inputs and outputs.

The workflow constructs owned values/entities and invokes domain methods. Domain class imports are not hidden infrastructure. Collaborator objects retain identity and method receivers; the constructor validates method availability, not semantic correctness. No container/interface-per-class or artificial business state is required by this dependency-free example. In NestJS, retain native constructor injection and module/provider wiring; the paired [Without NestJS / With NestJS guide](../../references/nestjs.md) preserves the same domain construction, sequencing and failure limits.

## Ownership and Lifetimes

Inputs and adapter DTOs are inert records with strings/arrays, not arbitrary object graphs or hostile accessors/prototypes. Domain constructors normalize schema fields explicitly. Adapters use `structuredClone` only for DTOs, never for behavior. Constructor/output and adapter-mutation tests cover nested tags. Each operation captures its input before the first suspension and keeps local variables through awaits.

The composition root's collaborators outlive all awaited calls. There are no disposable resources here. In a real integration, pass a per-call transaction/stream as a scoped argument or construct a request-scoped graph; a singleton must not retain a request resource. The creator/framework owns cleanup and keeps borrowed resources alive through completion. Constructor injection alone transfers no cleanup obligation. In the [certificate example](../certificate-text-element.mjs), the font is stable and constructor-supplied while `page` is borrowed per draw.

## Failure and Duplicate-Call Semantics

These are teaching assumptions, not product requirements:

| Event | Observable behavior |
| --- | --- |
| Invalid input, transition or policy denial | Throws/rejects before that domain object's state changes; no save/notification |
| Load rejects | Propagates; no save/notification |
| Save rejects before persisting | Rejects; no notification; memory-backed fixture remains active |
| Save persists then rejects | Rejects; cancellation remains saved; no notification; no rollback claim |
| Notify rejects | Rejects after saving; cancellation remains saved; the workflow cannot know whether an external notifier partially delivered |
| Sequential repeat, including retry after saved cancellation | Transition rejects; no further save/notification |
| Overlap for different IDs or separate instances | Independent call-local data; tested without cross-call mixing |
| Overlap for the same ID | Both may load active data, save cancelled data and send a notice; tests demonstrate two notices |

Awaiting save before notify provides order only. There is no transaction, reliable delivery, automatic retry, idempotency or same-ID concurrency control. In-memory writes are last-write-wins. Decide real repeated-call responses, persistence concurrency and delivery semantics from product requirements; do not infer them from object structure or add infrastructure just to demonstrate style.

## Verification Scope

[workflow.test.mjs](workflow.test.mjs) tests normal composition/delegation, invalid transitions without mutation, constructor/output nested aliases, injected adapters/policies, adapter mutation, independent calls/instances, capture before await, bare versus bound callbacks, load/save/notify failures, policy extension and duplicate-call limits. [The layout tests](../certificate-text-element.test.mjs) cover caller layout mutation, retained font identity, valid bounds and min/max sizing.

The old layout example was reproduced independently before correction: caller mutation changed sizes from `[10, 10]` expected to `[10, 2]` observed. The corrected source stays at `[10, 10]` under that attack. Language excerpt verification is listed separately in the [language notes](../../references/language-notes.md). None of these checks measures whether agents follow the revised skill.
