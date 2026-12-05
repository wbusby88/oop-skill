# Object Ownership: Worked Examples

Use these examples with [the skill](SKILL.md). They apply the repository's selected object policy across application code, including stateless workflows. Plain DTOs, generic pure kernels and thin framework entries remain useful.

## Navigation

- [Complete JavaScript workflow](#billing-subscriptions)
- [Without NestJS / With NestJS: the same cancellation](references/nestjs.md)
- [Certificate layout ownership](#certificate-layout)
- [Other domains](#fulfillment-logistics)
- [Language notes](#language-specific-defaults)
- [React Hooks, Context and optional Zustand](references/react.md)
- [Bad/good contrasts](#anti-pattern-catalog)
- [Narrow exceptions](#when-not-to-use-oop)
- [Verification limits](#verification-scenarios)

<a id="billing-subscriptions"></a>
## Complete JavaScript Workflow

The [runnable cancellation example](examples/cancellation/README.md) spans composition, entry, application, domain, policy and adapters. Read the linked source as one example:

| Path | Responsibility |
| --- | --- |
| [main.mjs](examples/cancellation/main.mjs) | Compose concrete collaborators next to entry |
| [entry.mjs](examples/cancellation/entry.mjs) | Thin framework-shaped function delegates |
| [cancel-subscription.mjs](examples/cancellation/cancel-subscription.mjs) | `CancelSubscription.execute` owns load → cancel → save → notify |
| [domain.mjs](examples/cancellation/domain.mjs) | `Subscription.cancel` guards active → cancelled; `CancellationReason` owns validated detached text/tags |
| [policy.mjs](examples/cancellation/policy.mjs) | Stateless channel eligibility rule, injected into domain construction |
| [adapters.mjs](examples/cancellation/adapters.mjs) | In-memory persistence and recording notification with detached DTOs |

`CancelSubscription` stores only stable collaborator references. Each call keeps its ID, reason and loaded subscription local, so independent IDs do not overwrite a shared operation slot. It captures input before its first `await`. Each save, notification and return receives a separate snapshot. The domain validates its own input even when called outside this workflow.

The constructor's explicit `{ repository, notifier, policy }` bag names a fixed set of roles. It is not a locator. Imports of domain/value classes are valid owned construction; infrastructure is supplied by the root. This dependency-free example needs no DI container or interface per class. Its manual application-root wiring is not a prescription for NestJS: retain native module/provider composition and constructor injection there. Ordinary per-operation domain construction stays the same; see the paired [Without NestJS / With NestJS versions](references/nestjs.md). Adapters deliberately retain their identity and receivers.

The example rejects sequential repeat cancellation. Save precedes notification, but a rejection may follow persistence, and overlapping calls for the same ID can send two notifications. These are documented, tested limits, not reliable delivery or transaction guarantees. See the [contract](examples/cancellation/README.md#failure-and-duplicate-call-semantics).

<a id="certificate-layout"></a>
## Certificate Layout Ownership

The old "good" example assigned `this.#layout = layout`. A private field still held the caller's mutable object: after construction, changing `layout.maxWidth` changed drawing from size `10` to `2` in an independent reproduction. A TypeScript `readonly` reference would not fix that alias.

The corrected [CertificateTextElement](examples/certificate-text-element.mjs) uses this construction boundary:

```js
constructor(text, layout, font) {
  // Validate text, positive finite bounds and min <= max (see complete source).
  const { minFontSize, maxFontSize, maxWidth } = layout;
  this.#text = text.trim();
  this.#layout = { minFontSize, maxFontSize, maxWidth };
  this.#font = font;
}
```

This is an excerpt of the tested JavaScript source, not a standalone constructor. Copying these three numbers fully detaches this flat schema; nested objects would need their own normalization/copying. The stable `font` is a constructor collaborator, intentionally shared. `draw(page)` accepts a borrowed per-draw resource. The caller keeps it open for the operation. Sizing belongs to the element's private method; exporting `resolveTextFontSize(elementFields...)` would strand its owned layout behavior outside the boundary.

The complete implementation validates values, clamps to min/max and handles zero measured width. It may overflow `maxWidth` at the minimum size; it does not promise wrapping or truncation. [Tests](examples/certificate-text-element.test.mjs) verify alias resistance, font identity and size bounds. Optional text handling stays at the call site. A parsing/rehydration factory needs actual translation semantics; `fromOptional` plus `new` and null checks adds no creation meaning.

<a id="fulfillment-logistics"></a>
## Fulfillment and Logistics

`Shipment.pack()` and `Shipment.ship()` protect reservation and transition invariants. A constructor-injected `ReservationPolicy` handles real allocation variation. A small `DispatchShipment.execute()` loads a shipment, invokes it and persists through injected adapter objects. It does not decide whether a packed shipment is valid by editing fields. Prefer policy composition over `ExpressShipment`/`ColdChainShipment` inheritance for code reuse.

Pick-path optimization may remain a generic pure algorithm on plain input/output data. The application object still owns querying the wave, invoking the kernel and publishing the resulting plan. An algorithm's purity does not exempt the surrounding workflow from the chosen style.

<a id="identity-access-management"></a>
## Identity and Access Management

`AccessGrant.revoke()` protects lifecycle transitions; an injected `AuthorizationPolicy` owns eligibility variation. An application object sequences loading, revocation and audit persistence. Thin middleware may translate the framework request and delegate. An access-matrix export also has an object-owned query/write workflow, even if its conversion kernel is a pure function. Do not invent `XPermissionService` interfaces for every class or weaken invariants with privileged subclasses.

<a id="language-specific-defaults"></a>
## Language-Specific Defaults

Prioritize the complete JavaScript example. Read [distinct TypeScript, Python, Java and C# notes](references/language-notes.md) for real construction, privacy, typing and cleanup differences. Go/Rust are portability caveats only. Keep normal framework UI/function conventions. The [React guide](references/react.md) shows the same domain/presenter objects behind a custom Hook with local state, shared Context state or an optional scoped Zustand store; display projections never become editable domain truth.

<a id="anti-pattern-catalog"></a>
## Bad/Good Contrasts

Snippets below are deliberately incomplete design contrasts, not additional runnable examples.

<a id="helper-modules-owning-domain-state"></a>
### Free Workflow Helpers

```js
// Bad: the domain can be rich while the application is still helper-owned.
export async function cancel(id) {
  const subscription = await globalRepository.load(id);
  subscription.cancel();
  await globalRepository.save(subscription);
  await globalNotifier.send(id);
}
// Good entry: sequencing lives in the injected application's execute method.
const handler = request => workflow.execute(request.body);
```

Even a pure `canCancel(subscriptionSnapshot)` is misplaced if it becomes the sole guardian of the transition. Keep the invariant in `Subscription.cancel`; inject a policy when eligibility varies. The workflow requests the transition and awaits effects.

### Disguised Locators

```js
// Bad even though something was injected:
constructor(services) { this.repo = services.get('repository'); }
// Also bad: this.services = services; execute() { this.services.repository... }
// A generic bag hides arbitrary dependencies or can change after construction.
// Good: fixed roles are extracted once, retained privately and used directly.
constructor({ repository, notifier, policy }) {
  this.#repository = repository; this.#notifier = notifier; this.#policy = policy;
}
```

No missing-role fallback to `new SqlRepository()` or imported singleton inside the consumer. The root explicitly chooses infrastructure; the object can still construct owned entities/values. A narrow bag is valid without getters or dynamic lookup.

### Mutable Alias Leakage

```js
// Bad: private, shallow copy and shallow freeze do not detach nested data.
this.#data = Object.freeze({ ...raw });
raw.reason.tags.push('bypass');
// Good for this known schema (with validation first):
this.#reason = new CancellationReason(raw.reason);
// snapshot() returns { text, tags: [...ownedTags] } each time.
```

Detach adapter output on ingress and send separate DTOs across save/notify/return boundaries. Capture call input before suspension. Share genuinely immutable values and intentional behavioral collaborators; cloning or freezing those collaborators can destroy methods or break their internal state updates. These are ownership boundaries for inert data and trusted collaborators, not a security sandbox against hostile getters/prototypes.

<a id="class-wrappers-over-data"></a>
### Unnecessary Class Wrappers

```js
// Bad: no responsibility beyond wrapping a generic calculation.
class CentsConverter { convert(cents) { return cents / 100; } }
// Good: pure kernel; do not grant it ownership of pricing policy.
const centsToUnits = cents => cents / 100;
```

Plain DTOs need no getters-only classes. Conversely, a stateless `CancellationPolicy.assertAllowed(reason)` or `CancelSubscription.execute(input)` has a real decision/coordination boundary; do not invent mutable fields to justify it. One method per class is not a goal.

<a id="god-services-and-managers"></a>
<a id="anemic-models"></a>
### Broad Managers and Anemic Models

```js
// Bad: unrelated responsibilities and externally enforced domain rules.
class ApplicationManager {
  cancel(record) { record.status = 'cancelled'; }
  exportInvoices() { /* unrelated workflow */ }
  rotateKeys() { /* unrelated workflow */ }
}
// Good: Subscription.cancel guards transitions;
// CancelSubscription.execute coordinates that cohesive use case;
// ExportInvoices and key rotation each have their own responsible boundary.
```

Do not split every private helper into a separate object either. Cohesion and the reason to change decide boundaries. Application sequencing belongs outside the entity; transition integrity stays inside it.

<a id="interface-cargo-culting"></a>
<a id="reuse-through-inheritance"></a>
### Interface and Inheritance Ceremony

Bad: `ISubscription`, `ISubscriptionImpl` and a subclass per shipping flag, introduced before any client needs them. Good: concrete objects internally, narrow role types at actual client/integration seams, and composed policies for independent variation. Substitution must preserve invariants; sharing code is insufficient justification for inheritance.

<a id="when-not-to-use-oop"></a>
## Narrow Exceptions, Not Workflow Opt-Outs

The legacy anchor is retained for existing links. The current policy permits generic pure calculations/conversions, plain DTOs and thin framework functions/components; it does not permit free query/export/routing workflows just because they are stateless. Keep ordinary UI render functions and hooks. Put substantial application sequencing behind a workflow method and delegate from the framework boundary. Use collection pipelines inside those methods when useful. Outside a repository that has selected this style, paradigm selection is a separate decision.

<a id="verification-scenarios"></a>
## Verification and Claim Limits

Run the [documented built-in tests](examples/cancellation/README.md#run) to verify example behavior. They cover invalid transitions without state changes, nested aliases, injected doubles and identities, independent calls/instances, callback binding, policy extension and async failure limits. A final review should trace every touched path from entry through workflow/domain to constructor-supplied collaborators and identify narrow exceptions.

These are example and guidance checks. Prepared pressure prompts and historical structural checks are not observed agent compliance. Agent adherence remains unmeasured by this candidate revision; separate comparative evaluation owns that evidence.
