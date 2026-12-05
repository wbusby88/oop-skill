# NestJS: Preserve DI and Object Ownership

This repository chooses domain-owned invariants and method-owned workflows. Nest does not mandate that design policy. Apply it within the application's native DI, modules, compiler and transport conventions. Do not replace a sound Nest graph to imitate a dependency-free example, or introduce an interface, wrapper or factory for every class.

**All new TypeScript/Nest excerpts below are UNCOMPILED/UNEXECUTED**, including tests and partial contrasts. They are documentation, not a shipped Nest fixture. The source research baseline is official live documentation accessed **2026-12-05**, checked against **Nest 12.6.3** source. This is a reference baseline, not a requirement to upgrade an existing app. No agent-adherence improvement or Nest runtime success has been measured.

## Same Cancellation, Two Composition Boundaries

Both versions implement the [existing cancellation contract](../examples/cancellation/README.md): capture input, load a snapshot, construct a subscription, cancel through its domain method, save, notify and return separate snapshots. The illustrative synchronous policy rejects `review-required`. The adapters store inert DTOs in memory and record notifications; they are explicit demo choices.

| Concern | Without NestJS | With NestJS |
| --- | --- | --- |
| Collaborator roles | Repository, notifier, synchronous policy | Same roles, normal class-token constructor injection |
| Composition | Manual `new` at application root | Module `providers`, `imports`, `exports` |
| Entry | Callback delegates to supplied workflow | Controller delegates to injected workflow |
| Domain ownership | Private state, runtime invariants, detached snapshots | Identical rules; ordinary per-operation constructors |
| Workflow | Method owns load → cancel → save → notify | Same sequencing; no per-call fields |
| Failure/concurrency | Partial persistence/delivery possible; same-ID overlap may notify twice | Same limits; DI adds no business guarantee |

### Without NestJS

The complete runnable JavaScript is in [main.mjs](../examples/cancellation/main.mjs), [workflow](../examples/cancellation/cancel-subscription.mjs), [domain](../examples/cancellation/domain.mjs), [adapters](../examples/cancellation/adapters.mjs), [policy](../examples/cancellation/policy.mjs) and [entry](../examples/cancellation/entry.mjs). Its root wires the same use case:

```js
// Root excerpt; imports and complete definitions are in the files above.
const repository = new MemorySubscriptions([
  { id: 'demo', status: 'active', reason: null },
]);
const notifier = new RecordingNotifier();
const policy = new SelfServiceCancellationPolicy();
const workflow = new CancelSubscription({ repository, notifier, policy });
const handler = request => cancellationEntry(request, workflow);
await handler({ body: {
  id: 'demo', reason: { text: 'no longer needed', tags: ['user'] },
} });
```

The workflow's named constructor bag binds fixed roles; it is not a registry. Its method constructs `CancellationReason` before awaiting and a local `Subscription` after loading. The following Nest version translates that same behavior to ordinary typed constructor parameters and native composition. No new domain/provider wrapper is needed.

### With NestJS

The following **virtual file listings** define the complete primary TypeScript example; they are not files shipped in this repository. Relative `.js` imports assume ESM TypeScript output. Keep local file organization in a real application.

Use the repository's supported **legacy-decorator, metadata-emitting pipeline**: for `tsc`, `experimentalDecorators: true` and `emitDecoratorMetadata: true`, with `reflect-metadata` loaded before decorated classes. These listings assume strict checking, an ES2022-or-later target and compatible NodeNext module/resolution settings. Other transpilers need their equivalent metadata transform; do not assume `tsconfig` alone changes their behavior. The research inspected framework development TS 5.9.3 and a starter declaring TS ^6.0.2; neither establishes a universal supported range. Preserve and verify the consuming app's toolchain. [Metadata option](https://www.typescriptlang.org/tsconfig/emitDecoratorMetadata.html), [legacy versus standard decorators](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-0.html#differences-with-experimental-legacy-decorators), [Nest SWC guidance](https://docs.nestjs.com/recipes/swc).

`domain.ts` — plain domain objects and DTO shapes, with no Nest dependency:

```ts
export type ReasonData = { text: string; tags: string[] };
export type Snapshot = {
  id: string; status: 'active' | 'cancelled'; reason: ReasonData | null;
};
export type CancelInput = { id: string; reason: ReasonData };

export class CancellationReason {
  #text: string;
  #tags: string[];
  constructor(raw: ReasonData) {
    if (!raw || typeof raw.text !== 'string' || !raw.text.trim() ||
        !Array.isArray(raw.tags) ||
        [...raw.tags].some(tag => typeof tag !== 'string' || !tag.trim())) {
      throw new Error('invalid cancellation reason');
    }
    this.#text = raw.text.trim();
    this.#tags = raw.tags.map(tag => tag.trim());
  }
  snapshot(): ReasonData { return { text: this.#text, tags: [...this.#tags] }; }
}

export class Subscription {
  #id: string;
  #status: 'active' | 'cancelled';
  #reason: CancellationReason | null;
  #policy: { assertAllowed(reason: ReasonData): void };
  constructor(raw: Snapshot, policy: { assertAllowed(reason: ReasonData): void }) {
    if (!raw || typeof raw.id !== 'string' || !raw.id.trim() ||
        !['active', 'cancelled'].includes(raw.status) ||
        (raw.status === 'active' && raw.reason !== null)) {
      throw new Error('invalid subscription');
    }
    if (typeof policy?.assertAllowed !== 'function') {
      throw new Error('policy collaborator required');
    }
    this.#id = raw.id.trim();
    this.#status = raw.status;
    this.#reason = raw.status === 'cancelled'
      ? new CancellationReason(raw.reason!) : null;
    this.#policy = policy;
  }
  cancel(raw: ReasonData): void {
    if (this.#status !== 'active') throw new Error('invalid cancellation transition');
    const reason = new CancellationReason(raw);
    this.#policy.assertAllowed(reason.snapshot()); // Synchronous, before mutation.
    this.#reason = reason;
    this.#status = 'cancelled';
  }
  snapshot(): Snapshot {
    return { id: this.#id, status: this.#status,
      reason: this.#reason?.snapshot() ?? null };
  }
}
```

The structural policy parameter describes the domain's client need; it is not a Nest token or a requirement to introduce an interface. A TypeScript `void` signature cannot enforce synchronous behavior: this is a trusted synchronous policy contract. A cancelled snapshot must contain a valid reason, checked by `CancellationReason` during rehydration. Transport DTO types do not replace these runtime checks.

`adapters.ts` — concrete, directly registered classes:

```ts
import { Injectable } from '@nestjs/common';
import type { ReasonData, Snapshot } from './domain.js';

@Injectable()
export class SubscriptionsRepository {
  #rows = new Map<string, Snapshot>([
    ['demo', { id: 'demo', status: 'active', reason: null }],
  ]);
  async load(id: string): Promise<Snapshot> {
    const row = this.#rows.get(id);
    if (!row) throw new Error('subscription not found');
    return structuredClone(row);
  }
  async save(row: Snapshot): Promise<void> {
    this.#rows.set(row.id, structuredClone(row));
  }
}
@Injectable()
export class RecordingNotifier {
  #messages: Snapshot[] = [];
  async send(row: Snapshot): Promise<void> {
    this.#messages.push(structuredClone(row));
  }
  messages(): Snapshot[] { return structuredClone(this.#messages); }
}
@Injectable()
export class SelfServiceCancellationPolicy {
  assertAllowed(reason: ReasonData): void {
    if (reason.tags.includes('review-required')) throw new Error('manual review required');
  }
}
```

`cancel-subscription.ts` — idiomatic class-token constructor injection first:

```ts
import { Injectable } from '@nestjs/common';
// Value imports: these classes are the runtime provider tokens.
import { SubscriptionsRepository, RecordingNotifier,
  SelfServiceCancellationPolicy } from './adapters.js';
import { CancellationReason, Subscription } from './domain.js';
import type { CancelInput, Snapshot } from './domain.js';

@Injectable()
export class CancelSubscription {
  constructor(
    private readonly subscriptions: SubscriptionsRepository,
    private readonly notifier: RecordingNotifier,
    private readonly policy: SelfServiceCancellationPolicy,
  ) {}
  async execute(input: CancelInput): Promise<Snapshot> {
    if (typeof input?.id !== 'string' || !input.id.trim()) {
      throw new Error('subscription id required');
    }
    const id = input.id.trim();
    const reason = new CancellationReason(input.reason); // Capture before await.
    const subscription = new Subscription(await this.subscriptions.load(id), this.policy);
    subscription.cancel(reason.snapshot());
    await this.subscriptions.save(subscription.snapshot());
    await this.notifier.send(subscription.snapshot());
    return subscription.snapshot();
  }
}
```

Retain collaborator identities and call methods with their receivers, as above. Copy/normalize owned data, never providers. Each effect and the caller receive a separate detached snapshot, including nested tags. TypeScript `private readonly` does not deep-freeze collaborators or provide runtime validation; the domain uses `#private` representation. The Nest container supplies managed constructor collaborators; the dependency-free workflow also checks collaborator method availability at construction. Neither check proves an adapter's semantics.

`cancellation.controller.ts` — transport extraction and delegation:

```ts
import { Body, Controller, Post } from '@nestjs/common';
import { CancelSubscription } from './cancel-subscription.js';
import type { CancelInput, Snapshot } from './domain.js';

@Controller('subscriptions')
export class CancellationController {
  constructor(private readonly cancellation: CancelSubscription) {}
  @Post('cancel')
  cancel(@Body() input: CancelInput): Promise<Snapshot> {
    return this.cancellation.execute(input);
  }
}
```

`cancellation.module.ts` — adapters have one owning module; consumers import it:

```ts
import { Module } from '@nestjs/common';
import { SubscriptionsRepository, RecordingNotifier,
  SelfServiceCancellationPolicy } from './adapters.js';
import { CancelSubscription } from './cancel-subscription.js';
import { CancellationController } from './cancellation.controller.js';

@Module({
  providers: [SubscriptionsRepository, RecordingNotifier, SelfServiceCancellationPolicy],
  exports: [SubscriptionsRepository, RecordingNotifier, SelfServiceCancellationPolicy],
})
export class CancellationAdaptersModule {}

@Module({
  imports: [CancellationAdaptersModule],
  providers: [CancelSubscription],
  controllers: [CancellationController],
  exports: [CancelSubscription],
})
export class CancellationModule {}

@Module({ imports: [CancellationModule] })
export class AppModule {}
```

`main.ts` — an HTTP bootstrap in an existing Nest app with its HTTP adapter:

```ts
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './cancellation.module.js';

const app = await NestFactory.create(AppModule);
await app.listen(3000);
```

POST `/subscriptions/cancel` with the same `demo` input as the manual version. This example supplies no HTTP error mapping or other transport policy; preserve the app's conventions. The complete module graph contains no domain providers, custom symbols, abstract contracts or forwarding workflow wrappers. For a single-module feature, `providers: [SubscriptionsRepository, RecordingNotifier, SelfServiceCancellationPolicy, CancelSubscription]` is also sufficient; do not add a module merely to match this illustration. [Providers](https://docs.nestjs.com/providers), [modules and shared providers](https://docs.nestjs.com/modules).

## Preserve the Configured Graph

These are **partial bad/good contrasts**, using the definitions above.

```ts
// Bad in a Nest controller handler OR another provider's constructor/method:
const cancellation = new CancelSubscription(
  new SubscriptionsRepository(), new RecordingNotifier(),
  new SelfServiceCancellationPolicy(),
);
return cancellation.execute(input);
// Good: use the injected cancellation.execute(input), as in the controller above.
```

Copying the manual root into a consumer resets storage and bypasses configured providers, lifecycle and overrides. The same error inside `useFactory` is still a bypass if it reconstructs already-managed adapters. Ordinary `new Subscription(...)` inside `execute` is valid owned domain construction; that is a different responsibility.

```ts
// Bad even when all collaborators were injected: the controller owns the use case.
const row = await this.subscriptions.load(input.id);
if (row.status !== 'active') throw new Error('invalid cancellation transition');
row.status = 'cancelled'; row.reason = input.reason;
await this.subscriptions.save(row);
await this.notifier.send(row);
// Good: controller delegates; execute sequences; Subscription.cancel guards mutation.
```

```ts
// Bad: a shared provider registration for every operation's domain data.
providers: [Subscription, CancellationReason];
// Good: providers contain stable collaborators/workflows, as above;
// execute creates its local CancellationReason and Subscription using ordinary new.
```

```ts
// Bad workflow excerpt: interleaved calls replace one shared slot and retain aliases.
this.reason = input.reason;
const row = await this.subscriptions.load(input.id);
const subscription = new Subscription(row, this.policy);
subscription.cancel(this.reason);
// Good: execute above captures detached reason/id before await and uses local variables.
```

No scope annotation, `private` or `readonly` cures that last ownership error.

## Optional Bindings, Not a New Default

Normal value-imported class tokens are inferred under the compatible metadata pipeline; decoration still needs registration and module visibility. `providers: [X]` is shorthand for `{ provide: X, useClass: X }`. Custom registration does **not** itself force `@Inject`. For example, `{ provide: SubscriptionsRepository, useClass: ConfiguredRepository }` can retain the primary constructor annotation when that implementation exists and satisfies the same role.

Use `@Inject(TOKEN)` when selecting a runtime token different from the inferred class, such as an existing symbol/string interface-role binding. Interfaces/type aliases and `import type` disappear. Constructor annotations cannot resolve erased interfaces; importing an inferred class token with `import type` also loses its runtime identity. Runtime abstract-class tokens can be inferred with a value import and compatible metadata, but need an appropriate implementation binding. Keep justified existing custom bindings. [Custom providers](https://docs.nestjs.com/fundamentals/custom-providers), [type-only import erasure](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-8.html#type-only-imports-and-export).

```ts
// Optional partial variant, not additional registrations for the primary example.
import { Inject, Injectable } from '@nestjs/common';
import { SubscriptionsRepository } from './adapters.js';
import type { Snapshot } from './domain.js';
export const SUBSCRIPTIONS = Symbol('SUBSCRIPTIONS'); // Export/import this one value.
interface SubscriptionStore {
  load(id: string): Promise<Snapshot>;
  save(row: Snapshot): Promise<void>;
}
@Injectable()
class StoreConsumer {
  constructor(@Inject(SUBSCRIPTIONS) private readonly store: SubscriptionStore) {}
}
// In the owning module, export SUBSCRIPTIONS if consumers in other modules need it:
// providers: [SubscriptionsRepository,
//   { provide: SUBSCRIPTIONS, useExisting: SubscriptionsRepository }]
// exports: [SUBSCRIPTIONS]
```

Do not recreate `Symbol('SUBSCRIPTIONS')` at the injection site: it is a different token. Match string tokens exactly. Keep shared tokens in a dependency-light file. The optional consumer only illustrates selection, not a new wrapper to add to cancellation.

| Form | Use when needed |
| --- | --- |
| Class shorthand / `useClass` | Register a class / choose its implementation; `useClass` constructs it |
| `useExisting` | Alias a visible registration; shares that instance in this default-scope graph |
| `useValue` | Supply an already-built value or test double; no recursive injection into it |
| `useFactory` | Compose a value from resolved dependencies, possibly with async initialization |

Registering a concrete class and separately binding a role via `useClass` constructs separate instances; use an alias if identity must be shared. Do not re-register the owning module's class in each consuming module: import its exporting module. Export the actual public token, and put modules in `imports`, providers in `providers`. The alias identity statement here assumes default scope; verify contextual/transient identities when those are used. [Custom providers](https://docs.nestjs.com/fundamentals/custom-providers), [module encapsulation](https://docs.nestjs.com/modules).

### Optional Third Form: Plain Workflow via useFactory

When integration genuinely needs explicit construction, keep the primary `CancelSubscription` constructor and `execute` body, remove only `@Injectable()` and its import from that workflow, and keep its other imports. Replace `providers: [CancelSubscription]` in `CancellationModule` with this metadata (all named classes remain value imports):

```ts
providers: [{
  provide: CancelSubscription,
  useFactory: (
    subscriptions: SubscriptionsRepository,
    notifier: RecordingNotifier,
    policy: SelfServiceCancellationPolicy,
  ) => new CancelSubscription(subscriptions, notifier, policy),
  inject: [SubscriptionsRepository, RecordingNotifier, SelfServiceCancellationPolicy],
}],
```

This is an alternative registration, not an extra wrapper or a mandate to convert valid injectable classes. `inject` order determines callback arguments; callback type annotations do not resolve them. The class remains a runtime token, so the controller still injects it normally. A registered factory composes; `execute` still performs load/domain/save/notify. An existing named-bag plain workflow can receive its bag here instead of being rewritten. Nest awaits async factory results before constructing dependents; initialization supplies no transaction, retry or delivery guarantee. [Factory providers](https://docs.nestjs.com/fundamentals/custom-providers#factory-providers-usefactory), [async providers](https://docs.nestjs.com/fundamentals/async-providers).

## Lifetimes and Resources

Default scope suits this workflow because fields retain stable collaborators and operation data remains local. Distinguish container lifetime from ownership of mutable business state:

| Scope | Framework behavior | Consequence for this policy |
| --- | --- | --- |
| `DEFAULT` | One shared instance per registration | Shared workflow fields must not hold call data |
| `REQUEST` | Contextual instance; request scope propagates toward consumers | Default dependencies stay shared; parallel calls in one context can still interleave |
| `TRANSIENT` | Dedicated instance per injecting consumer/context | Injection into a singleton is supported; the consumer retains it across calls |

Transient does not mean per method call. Request scope does not detach aliased data, serialize operations or close resources automatically. Durable context trees may intentionally be shared across requests. Plain operation-local values/entities require no scope or registration. [Injection scopes](https://docs.nestjs.com/fundamentals/injection-scopes).

Workflows borrow shared pools and other injected resources; injection does not transfer disposal ownership. Application hooks suit application-lifetime resources. Request-scoped classes do not receive application lifecycle hooks, and garbage collection is not disposal. A per-operation acquirer must keep its lease alive until work settles. This **generic partial method**, outside the cancellation demo, assumes `this.resources.acquire()` returns an owned lease with async `close()`, and `this.operation.execute(captured, lease)` borrows it:

```ts
// captured is already normalized/detached BEFORE acquisition's await.
const lease = await this.resources.acquire();
try {
  return await this.operation.execute(captured, lease);
} finally {
  await lease.close();
}
```

`return this.operation.execute(...)` inside that `try` would close too early. This minimal shape allows a close error to replace a work error: a real integration must define and test preservation/reporting of both (for example an `AggregateError`). The acquirer must clean up partial acquisition before rejecting. Prefer an established resource-scope API with those semantics. Neither shape implies commit/rollback. Await all operation work before closing the app/container. In inspected Nest 12.6.3, destroy hooks await `allSettled` and log failures; successful `close()` alone is not proof every resource closed successfully. [Lifecycle events](https://docs.nestjs.com/fundamentals/lifecycle-events), [pinned destroy-hook source](https://github.com/nestjs/nest/blob/v12.6.3/packages/core/hooks/on-module-destroy.hook.ts).

Keep `ModuleRef` secondary, at a genuine dynamic/plugin/framework boundary. `get` retrieves registered static providers; scoped or implicitly request-scoped graphs need `resolve` with the appropriate context. Reusing an explicit context can reuse instances; `resolve` does not always mean fresh. Synthetic contexts needing `REQUEST` must have their request registered; an existing request should retain its context. `create` instantiates an unregistered class dynamically. Pass resolved narrow collaborators onward; do not make domain methods or each workflow step locate services. Avoid introducing cycles or `forwardRef` merely to reorganize this use case. [ModuleRef](https://docs.nestjs.com/fundamentals/module-ref), [circular dependency caveats](https://docs.nestjs.com/fundamentals/circular-dependency).

## Test the Real Wiring and Ownership

The following **UNCOMPILED/UNEXECUTED** virtual `cancellation.test.ts` uses `node:test`, `@nestjs/testing` and the primary listings above. It imports the actual feature module, overrides class tokens before compilation, and retrieves the real workflow. Class tokens need no custom symbols for testability. In an existing project, use its test runner and compiler pipeline.

```ts
import 'reflect-metadata';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Test } from '@nestjs/testing';
import { CancellationModule } from './cancellation.module.js';
import { CancelSubscription } from './cancel-subscription.js';
import { CancellationController } from './cancellation.controller.js';
import { SubscriptionsRepository, RecordingNotifier } from './adapters.js';
import type { Snapshot } from './domain.js';

test('real feature uses the notifier double and rejects a repeated transition', async () => {
  const sent: Snapshot[] = [];
  const notice = { async send(row: Snapshot) { sent.push(structuredClone(row)); } };
  const ref = await Test.createTestingModule({ imports: [CancellationModule] })
    .overrideProvider(RecordingNotifier).useValue(notice).compile();
  try {
    await ref.init();
    const workflow = ref.get(CancelSubscription);
    assert.equal(ref.get(RecordingNotifier), notice);
    const input = { id: 'demo', reason: { text: 'done', tags: ['user'] } };
    const expected = { id: 'demo', status: 'cancelled', reason: input.reason };
    const result = await ref.get(CancellationController).cancel(input);
    assert.deepEqual(result, expected);
    assert.deepEqual(sent, [expected]); // Actual use, not merely successful resolution.
    result.reason!.tags.push('caller mutation');
    assert.deepEqual(sent, [expected]);
    await assert.rejects(workflow.execute(input), /invalid cancellation transition/);
    assert.equal(sent.length, 1); // Real Subscription invariant still applies.
  } finally { await ref.close(); }
});

test('distinct overlapping operations capture inputs and detach effect DTOs', async () => {
  const releases = new Map<string, () => void>();
  const saved: Snapshot[] = [];
  const sent: Snapshot[] = [];
  const store = {
    async load(id: string): Promise<Snapshot> {
      await new Promise<void>(resolve => { releases.set(id, resolve); });
      return { id, status: 'active', reason: null };
    },
    async save(row: Snapshot) {
      saved.push(structuredClone(row));
      row.reason!.tags.push('adapter mutation'); // Must not reach notifier/return.
    },
  };
  const notice = { async send(row: Snapshot) { sent.push(structuredClone(row)); } };
  const ref = await Test.createTestingModule({ imports: [CancellationModule] })
    .overrideProvider(SubscriptionsRepository).useValue(store)
    .overrideProvider(RecordingNotifier).useValue(notice).compile();
  try {
    const workflow = ref.get(CancelSubscription);
    const a = { id: 'A', reason: { text: 'reason A', tags: ['A'] } };
    const b = { id: 'B', reason: { text: 'reason B', tags: ['B'] } };
    const expected = [a, b].map(input => ({
      id: input.id, status: 'cancelled' as const, reason: structuredClone(input.reason),
    }));
    const first = workflow.execute(a);
    const second = workflow.execute(b);
    // execute has reached each synchronous load call, which installed its barrier.
    a.id = 'changed'; a.reason.tags.push('caller mutation');
    b.reason.text = 'changed';
    releases.get('B')!();
    const resultB = await second;
    releases.get('A')!();
    const resultA = await first;
    assert.deepEqual([resultA, resultB], expected);
    assert.deepEqual(saved, [expected[1], expected[0]]);
    assert.deepEqual(sent, [expected[1], expected[0]]);
  } finally { await ref.close(); }
});

test('unoverridden demo feature composes', async () => {
  const ref = await Test.createTestingModule({ imports: [CancellationModule] }).compile();
  try {
    await ref.init();
    const result = await ref.get(CancelSubscription).execute({
      id: 'demo', reason: { text: 'done', tags: ['user'] },
    });
    assert.deepEqual(ref.get(RecordingNotifier).messages(), [result]);
  } finally { await ref.close(); }
});
```

`compile()` constructs the graph; use `init()` for lifecycle assertions and always await `close()`. Direct controller/workflow method calls do **not** exercise the HTTP pipeline (guards, pipes, interceptors, middleware or transport error mapping). Add separate HTTP checks where those behaviors matter. Do not replace the real workflow with a double or rebuild a parallel test-only provider list and call that proof of feature wiring. [Testing utilities and overrides](https://docs.nestjs.com/fundamentals/testing), [standalone application limits](https://docs.nestjs.com/standalone-applications).

Retain pure domain tests for invalid construction, policy denial before mutation, repeated-transition rejection, nested constructor/output aliases and synchronous policy substitution. Retain load/save/notify failure checks from the [existing suite](../examples/cancellation/workflow.test.mjs). If an application uses non-default scopes, also probe contextual reuse/isolation, retained transient instances across calls, default dependency sharing and actual cleanup behavior; the default-scope tests above do not establish those properties.

Both variants preserve the [same failure limits](../examples/cancellation/README.md#failure-and-duplicate-call-semantics): load failure stops effects; save may persist then reject with no notice; notify can partially deliver then reject after saving; retry after a saved cancellation rejects the transition. Distinct-operation isolation is not same-ID concurrency control: two calls can both load active data and send two notices. Neither DI, scope changes nor async initialization supplies rollback, idempotency, automatic retries or durable delivery.

## Review and Evidence Boundaries

Trace entry → injected workflow → domain transition → configured adapters. Check ordinary owned domain construction, stable provider identity/receivers, detached input/output data, call-local mutable state and matching module exports. Check the same trace after extension, not just on the showcase path. Preserve existing justified bindings and local framework conventions; no universal interface or factory requirement follows from constructor collaboration.

The research used [Nest 12.6.3](https://github.com/nestjs/nest/releases/tag/v12.6.3), [its scope implementation](https://github.com/nestjs/nest/blob/v12.6.3/packages/core/injector/instance-wrapper.ts), and the [pinned official starter configuration](https://github.com/nestjs/typescript-starter/blob/3096ee7ccefed9afab2835f903ea9ad0956d62c5/tsconfig.json), accessed 2026-12-05. Reports also spot-checked v11.1.9 transient caching; that is not full v11 certification. Source reading establishes the rationale, not compilation, graph execution, resource correctness or agent adherence. Compile and execute any adapted listings in the consuming project's supported toolchain before claiming those results. No Nest dependency or runtime/evaluation infrastructure is added by this guide.
