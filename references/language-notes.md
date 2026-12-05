# Translate Ownership, Not Identical Syntax

Use the [complete JavaScript example](../examples/cancellation/README.md) as the primary implementation. The excerpts here illustrate language mechanisms; they are not equivalent production suites. Keep normal framework endpoints, functions, components and resource scopes, with application work delegated to objects. Constructor injection binds behavior; it does not transfer cleanup ownership.

## JavaScript

`new Type(...)`, `#private` fields and prototype methods provide the example's construction/encapsulation boundary. Preserve a method's receiver with `input => workflow.execute(input)` or `workflow.execute.bind(workflow)` at callback boundaries. Normalize known DTO schemas rather than copying arbitrary graphs. The example's `structuredClone` is limited to inert adapter DTOs; do not clone collaborator instances. Private references and shallow freezing do not detach nested data.

`#field` is native JavaScript syntax enforced by the runtime, not an underscore-style convention. `_field` is convention only. JS can have a public property literally named `private`, but has no `private` access modifier. TypeScript's `private field` modifier is checked by the type checker and erased at runtime; TS also supports `#fields`. Keep `#fields` in plain-JS examples. They do not prevent leaked mutable aliases or form a general security sandbox. See [MDN private elements](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Private_elements) and [TypeScript privacy caveats](https://www.typescriptlang.org/docs/handbook/2/classes.html#caveats).

For React, keep function components and Hooks at the framework boundary. See [plain objects with React Hooks, Context and optional Zustand](react.md) for domain-owned truth and immutable display projections, with no application observer API.

The complete `.mjs` examples and tests run with Node's built-in tools. These dependency-free examples need no framework, package manifest or DI container; that does not prescribe avoiding an existing container. A creator keeps per-call resources alive until awaited work finishes; injection does not imply `close()` ownership.

## TypeScript

**Not compiled or type-checked here:** `tsc` was not on PATH. This role-typing excerpt assumes the domain's `Subscription` class and its synchronous `cancel()` method, with no attempt to reproduce the full example:

```ts
interface SubscriptionStore {
  load(id: string): Promise<Subscription>;
  save(subscription: Subscription): Promise<void>;
}
interface CancellationNotifier { send(id: string): Promise<void>; }
class CancelSubscription {
  #store: SubscriptionStore;
  #notifier: CancellationNotifier;
  constructor(store: SubscriptionStore, notifier: CancellationNotifier) {
    this.#store = store;
    this.#notifier = notifier;
  }
  async execute(id: string): Promise<void> {
    const subscription = await this.#store.load(id);
    subscription.cancel();
    await this.#store.save(subscription);
    await this.#notifier.send(id);
  }
}
```

Use structural role types where clients need them, or concrete collaborator types internally. `private` and `readonly` checks constrain TypeScript callers during checking; they do not validate untrusted runtime input, deep-freeze data or supply JS runtime privacy. `#private` supplies the runtime field boundary. Runtime validation, detached snapshots, awaited resource scopes and callback binding still apply. Compile with the repository's actual compiler/target before claiming type safety. See the [TypeScript class documentation](https://www.typescriptlang.org/docs/handbook/2/classes.html#caveats).

The role-typing excerpt above is framework-independent, not Nest runtime registration guidance. For NestJS, preserve native class-token injection and the supported metadata-emitting compiler pipeline; interfaces and type-only imports disappear at runtime. See [NestJS integration](nestjs.md) for complete bindings and optional custom tokens.

## Python

`Type(args)` initializes via `__init__`; use ordinary classes for domain/workflow behavior. Underscore fields and name mangling are cooperative privacy, not inaccessible storage. Extracted instance methods retain their receiver. Duck typing is sufficient; an optional `typing.Protocol` documents a role without forcing nominal inheritance, runtime signature validation or semantic correctness. See [Python classes](https://docs.python.org/3/tutorial/classes.html#private-variables) and [Protocol typing](https://typing.python.org/en/latest/spec/protocol.html).

**Python 3.15 syntax-checked and exercised with small doubles; no static type check.** Synchronous translation excerpt:

```python
class Subscription:
    def __init__(self, subscription_id):
        if not isinstance(subscription_id, str) or not subscription_id.strip():
            raise ValueError("id required")
        self._id = subscription_id.strip()
        self._cancelled = False

    def cancel(self):
        if self._cancelled:
            raise ValueError("invalid transition")
        self._cancelled = True

    def snapshot(self):
        return (self._id, self._cancelled)

class CancelSubscription:
    def __init__(self, store, notifier):
        self._store = store
        self._notifier = notifier

    def execute(self, subscription_id):
        subscription = self._store.load(subscription_id)
        subscription.cancel()
        self._store.save(subscription)
        self._notifier.send(subscription_id)
```

Do not claim this protects against deliberate `_cancelled` writes. Use dataclasses for plain records/values where appropriate. `frozen=True` blocks field rebinding, not mutation of a referenced list; tuple membership also does not freeze mutable members. Normalize/copy nested owned input and output. Immutable elements can be shared. See [frozen dataclasses](https://docs.python.org/3/library/dataclasses.html#frozen-instances). The creating `with`/`async with` scope or framework owns resource exit; consumers borrow injected services unless an explicit contract transfers ownership.

## Java

**Compiled with `javac 25.0.1`; not runtime-tested.** Synchronous excerpt, independent of the JS DTO schema:

```java
import java.util.Objects;

final class Subscription {
    private final String id;
    private boolean cancelled;
    Subscription(String id) {
        if (id == null || id.isBlank()) throw new IllegalArgumentException("id required");
        this.id = id.strip();
    }
    String id() { return id; }
    void cancel() {
        if (cancelled) throw new IllegalStateException("invalid transition");
        cancelled = true;
    }
}
interface SubscriptionStore {
    Subscription load(String id);
    void save(Subscription subscription);
}
interface CancellationNotifier { void send(String id); }
final class CancelSubscription {
    private final SubscriptionStore store;
    private final CancellationNotifier notifier;
    CancelSubscription(SubscriptionStore store, CancellationNotifier notifier) {
        this.store = Objects.requireNonNull(store);
        this.notifier = Objects.requireNonNull(notifier);
    }
    void execute(String id) {
        var subscription = store.load(id);
        subscription.cancel();
        store.save(subscription);
        notifier.send(subscription.id());
    }
}
```

Use `new` and constructors, private fields and intent methods. Concrete types or narrow declared role interfaces both work. `final` fixes a reference, not its target's mutable contents; `List.copyOf` is shallow, so nested mutable elements need separate treatment. Records are also shallow carriers. See [reference/final semantics](https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html#jls-4.12.4). Use the creator's `try`-with-resources for owned `AutoCloseable` resources; a consumer does not close a shared injected store just because it uses it. See [AutoCloseable](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/AutoCloseable.html).

## C#

**Not compiled:** `dotnet` was not on PATH. Synchronous translation excerpt:

```csharp
sealed class Subscription {
    private bool cancelled;
    public string Id { get; }
    public Subscription(string id) {
        if (string.IsNullOrWhiteSpace(id)) throw new System.ArgumentException("id required");
        Id = id.Trim();
    }
    public void Cancel() {
        if (cancelled) throw new System.InvalidOperationException("invalid transition");
        cancelled = true;
    }
}
interface ISubscriptionStore {
    Subscription Load(string id);
    void Save(Subscription subscription);
}
interface ICancellationNotifier { void Send(string id); }
sealed class CancelSubscription {
    private readonly ISubscriptionStore store;
    private readonly ICancellationNotifier notifier;
    public CancelSubscription(ISubscriptionStore store, ICancellationNotifier notifier) {
        this.store = store ?? throw new System.ArgumentNullException(nameof(store));
        this.notifier = notifier ?? throw new System.ArgumentNullException(nameof(notifier));
    }
    public void Execute(string id) {
        var subscription = store.Load(id);
        subscription.Cancel();
        store.Save(subscription);
        notifier.Send(subscription.Id);
    }
}
```

Use `new`, private fields and validated methods/properties. A get-only property holding a mutable collection still exposes its contents. `readonly` fields prevent reference reassignment after construction, not target mutation; records and `IReadOnlyList<T>` do not automatically provide deep immutability. See [C# readonly](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/keywords/readonly). Use concrete or narrow interface roles; no interface per class or container is mandatory. With a container, its scope disposes the services it creates; otherwise make the creator's `using`/`await using` responsibility explicit. Borrowers must not dispose shared injected services. See [.NET disposal guidance](https://learn.microsoft.com/en-us/dotnet/core/extensions/dependency-injection/guidelines#disposal-of-services).

## Go and Rust Portability Caveats

Documentation-only, uncompiled here; these are not supported example suites. Go uses receiver methods, package privacy and conventional `NewType` functions; exported types still permit zero-value construction, so `New` alone cannot guarantee validity. See [Effective Go construction](https://go.dev/doc/effective_go#composite_literals). Rust uses structs, `impl`, module privacy and an ordinary associated `new` function; moved values/handles and borrowed lifetimes require different resource choices. See [Rust methods/construction](https://doc.rust-lang.org/book/ch05-03-method-syntax.html) and [module privacy](https://doc.rust-lang.org/book/ch07-03-paths-for-referring-to-an-item-in-the-module-tree.html). Transfer behavioral boundaries rather than class syntax. Neither language's mechanisms establish cancellation policy or delivery guarantees.
