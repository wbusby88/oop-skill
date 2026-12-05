# Plain Objects with React Hooks, Context and Zustand

Use **Object/Class → custom Hook providing object and display state → function component**. Keep capacity rules in `SeatSelection`, presentation behavior in `SeatPicker`, and rendering/subscription mechanics at the React boundary. This is this repository's stricter object convention, not an official React or Zustand requirement. It needs no observable model, MobX, class components or application-defined observer API.

Choose one integration: [local state](#a-local-react-state), [shared React state](#b-shared-react-state-through-context), or [scoped Zustand](#c-alternative-scoped-zustand-through-context). Zustand is optional; it is not installed by this guide or recommended for every feature. Each variant uses the same synchronous classes below.

## Shared Domain and Presenter

Illustrative module `seat-picker.js` (framework-independent JavaScript; executed with small doubles during documentation validation):

```js
export class SeatCapacityError extends RangeError {}

export class SeatSelection {
  #quantity;
  #maximum;

  constructor(maximum, quantity = 0) {
    if (!Number.isInteger(maximum) || maximum <= 0) {
      throw new RangeError('maximum must be a positive integer');
    }
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > maximum) {
      throw new RangeError('quantity must be an integer within capacity');
    }
    this.#maximum = maximum;
    this.#quantity = quantity;
  }

  get quantity() { return this.#quantity; }

  increase() {
    if (this.#quantity >= this.#maximum) {
      throw new SeatCapacityError('No more seats available');
    }
    this.#quantity += 1;
  }
}

export class SeatPicker {
  #domain;
  #view;

  constructor(domain, view) {
    this.#domain = domain;
    this.#view = view;
  }

  increase() {
    let error = null;
    try {
      this.#domain.increase();
    } catch (failure) {
      if (!(failure instanceof SeatCapacityError)) throw failure;
      error = 'You have reached the seat limit.';
    }
    this.#view.show(Object.freeze({ quantity: this.#domain.quantity, error }));
  }
}
```

`SeatSelection` is authoritative domain state. Its read-only getter exposes a number, and overflow rejects before mutation. `SeatPicker` owns translating that expected domain rejection to display text. The catch covers only the domain command and only its dedicated error type: programming failures and failures from `view.show` propagate. If publication fails after a successful increase, domain state has already advanced; this example provides no rollback.

The `{quantity,error}` object is a detached, immutable display projection, not independently editable domain truth. It contains only primitive values, so a fresh object plus `Object.freeze` suffices for this schema. Nested mutable data would require normalization/copying as well. Do not expose a display setter to components, reconstruct domain state from the projection, or move capacity checks into state adapters. Collaborator identities are intentionally retained.

`#quantity` is native JavaScript private-field syntax enforced by the runtime, not an underscore convention. `_quantity` is convention only. JavaScript permits a public property literally named `private`, but has no `private` access modifier. TypeScript's `private quantity` modifier is checked by the type checker and erased at runtime; TypeScript also supports `#quantity`. Continue using `#fields` in plain JS. Privacy alone neither prevents leaked mutable aliases nor provides a general security sandbox. See [MDN private elements](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Private_elements), [TypeScript privacy caveats](https://www.typescriptlang.org/docs/handbook/2/classes.html#caveats), and the [language notes](language-notes.md#javascript).

## A: Local React State

Illustrative `local-seat-picker.jsx`. All JSX/library examples in this guide are **unexecuted**: React and Zustand were unavailable in the documentation checkout. These named modules are copyable examples, not files shipped as a React app. The examples assume a JSX toolchain with the automatic JSX runtime.

```jsx
import { useState } from 'react';
import { SeatSelection, SeatPicker } from './seat-picker.js';

export function useLocalSeatPicker(maximum) {
  const [domain] = useState(() => new SeatSelection(maximum));
  const [state, setState] = useState(() =>
    Object.freeze({ quantity: domain.quantity, error: null })
  );
  const [picker] = useState(() => new SeatPicker(domain, {
    show(next) { setState(next); },
  }));
  return { picker, state };
}

export function LocalSeatFeature({ maximum }) {
  const { picker, state } = useLocalSeatPicker(maximum);
  return (
    <section aria-label="Seat selection">
      <p>Seats: {state.quantity}</p>
      {state.error && <p role="alert">{state.error}</p>}
      <button type="button" onClick={() => picker.increase()}>Add seat</button>
    </section>
  );
}

export function LocalBookingSeats({ bookingId, maximum }) {
  return <LocalSeatFeature key={bookingId} maximum={maximum} />;
}
```

The Hook owns display state and lazily constructs the graph once for the retained mounted scope. Initial display quantity comes from that domain instance. The narrow object literal adapter only publishes; a class per setter would add no ownership. Keep Hooks in functions and use function components normally. The event closure preserves the picker's receiver; passing `picker.increase` directly would lose it.

Constructors must not publish, fetch, subscribe or start effects. React may call lazy initializers twice in development Strict Mode, ignoring one result; construction must be safe to discard. Subsequent renders retain the selected objects, not recreate them for each click. React state setters have stable identity. These mechanisms come from [React's `useState` reference](https://react.dev/reference/react/useState).

`maximum` and other construction configuration are fixed for the mounted feature scope. A changed prop does not reconfigure this graph. On account/booking/configuration changes, deliberately remount with a suitable stable key (include the configuration identity when it can change), or design an explicit replacement API with defined reset/migration behavior. The booking key above assumes capacity is fixed for that booking. Do not use `useMemo` as an object-lifetime guarantee: React documents it as a cache that can be discarded. See [`useMemo`](https://react.dev/reference/react/useMemo).

Separate calls to `useLocalSeatPicker` create independent state. Sharing Hook logic does not share its state; consumers must read a shared provider or store to share an instance. See [React's custom Hook guide](https://react.dev/learn/reusing-logic-with-custom-hooks).

## B: Shared React State through Context

Illustrative `shared-seat-picker.jsx`, using A's Hook. The feature provider calls it **once**, then shares that result through a private Context. Count and button consumers refer to the same picker and display state.

```jsx
import { createContext, useContext } from 'react';
import { useLocalSeatPicker } from './local-seat-picker.jsx';

const SeatPickerContext = createContext(null);

export function SeatPickerProvider({ maximum, children }) {
  const value = useLocalSeatPicker(maximum);
  return (
    <SeatPickerContext.Provider value={value}>
      {children}
    </SeatPickerContext.Provider>
  );
}

export function useSeatPicker() {
  const value = useContext(SeatPickerContext);
  if (value === null) throw new Error('SeatPickerProvider is required');
  return value;
}

function SeatCount() {
  const { state } = useSeatPicker();
  return <p>Seats: {state.quantity}</p>;
}

function SeatButton() {
  const { picker, state } = useSeatPicker();
  return (
    <>
      <button type="button" onClick={() => picker.increase()}>Add seat</button>
      {state.error && <p role="alert">{state.error}</p>}
    </>
  );
}

export function SharedBookingSeats({ bookingId, maximum }) {
  return (
    <SeatPickerProvider key={bookingId} maximum={maximum}>
      <SeatCount />
      <SeatButton />
    </SeatPickerProvider>
  );
}
```

Context distributes an instance/value; it does not make private mutations reactive. Here `view.show` updates React state, and a changed Context value reaches consumers. React compares provider values with `Object.is`; every consumer of this combined Context rerenders on a new value, including consumers interested only in commands. If that matters after measurement, split stable commands and changing state into separate private contexts. No extra abstraction is needed for this example. See [`useContext`](https://react.dev/reference/react/useContext).

## C: Alternative Scoped Zustand through Context

Illustrative `zustand-seat-picker.jsx`. This is an **alternative module to B**, not declarations to concatenate with it. It imports the exact same domain and presenter as A. Context holds stable `{picker,store}`; Zustand handles subscription mechanics internally. Application classes expose no `subscribe`/observer API.

```jsx
import { createContext, useContext, useState } from 'react';
import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';
import { SeatSelection, SeatPicker } from './seat-picker.js';

const SeatPickerContext = createContext(null);

export function SeatPickerProvider({ maximum, children }) {
  const [value] = useState(() => {
    const domain = new SeatSelection(maximum);
    const store = createStore(() =>
      Object.freeze({ quantity: domain.quantity, error: null })
    );
    const picker = new SeatPicker(domain, {
      show(next) { store.setState(next, true); },
    });
    return { picker, store };
  });
  return (
    <SeatPickerContext.Provider value={value}>
      {children}
    </SeatPickerContext.Provider>
  );
}

export function useSeatPicker() {
  const value = useContext(SeatPickerContext);
  if (value === null) throw new Error('SeatPickerProvider is required');
  const quantity = useStore(value.store, state => state.quantity);
  const error = useStore(value.store, state => state.error);
  return { picker: value.picker, state: Object.freeze({ quantity, error }) };
}

function SeatCount() {
  const { state } = useSeatPicker();
  return <p>Seats: {state.quantity}</p>;
}

function SeatButton() {
  const { picker, state } = useSeatPicker();
  return (
    <>
      <button type="button" onClick={() => picker.increase()}>Add seat</button>
      {state.error && <p role="alert">{state.error}</p>}
    </>
  );
}

export function ZustandBookingSeats({ bookingId, maximum }) {
  return (
    <SeatPickerProvider key={bookingId} maximum={maximum}>
      <SeatCount />
      <SeatButton />
    </SeatPickerProvider>
  );
}
```

[`createStore`](https://zustand.docs.pmnd.rs/reference/apis/create-store) is the vanilla store factory; [`useStore`](https://zustand.docs.pmnd.rs/reference/hooks/use-store) connects a supplied store to React through selectors. Selecting primitives avoids allocating a fresh object as a selector result. This Hook subscribes to both primitives, so both consumers can rerender when either changes; it is not a claim of per-component field isolation. Its returned `state` is a disposable read projection, never a route back to domain mutation. Components receive neither the raw store nor `setState`.

`store.setState(next, true)` replaces the entire display snapshot rather than shallow-merging. Only display data lives in the store: replacement cannot delete commands because the picker lives outside it. Keep updates immutable and keep business rules out of this publication adapter. See [Zustand's merge/replacement semantics](https://zustand.docs.pmnd.rs/learn/guides/immutable-state-and-merging).

Construct the model graph near feature entry with stable collaborator objects; do not introduce a global services bag, lookup registry or module-global mutable store. Each provider creates its own graph. For server rendering, choose request scopes and matching server/client initialization deliberately; the [Zustand Next.js guide](https://zustand.docs.pmnd.rs/learn/guides/nextjs) describes request isolation and hydration concerns. This example has not verified SSR or hydration.

## Extending to Asynchronous Work

Keep construction stable and inert. Actual external synchronization belongs in an Effect with matching cleanup and correct dependencies; account for development setup/cleanup repetition. See [React's `useEffect` reference](https://react.dev/reference/react/useEffect). Choose scoped resource ownership, cancellation/disposal, concurrent-command and stale-result policy, and partial-failure semantics before adding async commands. Cleanup must prevent obsolete work from publishing into a replaced scope. The synchronous example proves none of those guarantees; it needs no outbox or async infrastructure.

## Validation Scope and Context

The framework-independent snippet was exercised with doubles for construction, capacity rejection without mutation, publication, unexpected-error propagation, independent instances and detached immutable output. JSX/library examples were checked against the linked primary docs, but were not mounted, compiled or tested under StrictMode, SSR or hydration. No comparative agent trials were run; documentation delivery does not establish improved adherence.

For original-author discussion of scoped store composition and Context as an injection boundary, see [TkDodo](https://tkdodo.eu/blog/zustand-and-react-context) and [Test Double](https://testdouble.com/insights/react-context-for-dependency-injection-not-state-management). Those articles provide context; the mechanisms above are grounded in official references, and the object-ownership policy is ours.
