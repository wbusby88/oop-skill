---
name: object-oriented-programming
description: Use when planning, implementing, extending, refactoring, or reviewing application code in a repository with a chosen object-oriented style, when a user requests objects throughout an application, or when workflows drift into free helpers, hidden dependencies, anemic models, or broad managers.
---

# Object-Oriented Application Code

Honor the selected object style throughout the touched application paths: small objects receive behavioral collaborators through constructors and expose outcome methods. This is a repository design choice, not a claim that OOP is universally superior. Do not reopen that choice by treating exports, jobs, routing, or other workflows as procedural exceptions.

## Work in the Repository

1. Inspect representative neighboring domain, workflow, adapter, composition and entry code plus affected call sites before designing. Identify the authorized change boundary.
2. Map responsibilities to owners: domain invariants, application sequencing, policy variation and external effects. Preserve sound native framework DI and lifetime conventions; choose a consistent construction convention within each kind of object.
3. Follow sound local conventions. If a local convention violates the selected policy, identify the conflict and make a bounded correction or report it; never copy it silently or authorize a whole-repository rewrite.
4. Implement the smallest cohesive objects, then trace the result from entry through workflow, domain and collaborators. Inspect extensions and call sites as well as the showcase class.

## Assign Behavior Before Choosing Syntax

| Responsibility | Owner |
| --- | --- |
| Valid state and transitions | Entity/value object with private representation and intent methods |
| One cohesive use case: load, invoke domain, save, notify | Application object method with injected collaborators |
| Independently variable decision | Focused policy object; may be stateless |
| Storage, transport or other effects | Adapter objects behind the roles their clients need |

A workflow object can be justified by collaborator binding and sequencing alone. Do not fabricate business state or collect unrelated use cases into an `ApplicationManager`. Keep domain invariants in their domain owner even when policies vary. Use SOLID to check cohesion, substitution and client boundaries after identifying ownership; require neither a DI container nor an interface per class. Prefer composition to inheritance for variation or reuse.

## Construction and Collaboration

- Use ordinary constructors for ordinary valid domain/entity/value creation; preserve framework-managed construction for registered collaborators. Factories need distinct parsing, rehydration, acquisition or framework composition semantics; avoid `create`/`fromOptional` aliases for `new` plus null checks.
- Supply stable behavioral collaborator **objects** through constructors. Explicit parameters or narrow, named dependency bags are valid; generic `services`, registries, dynamic lookup, hidden singletons and arbitrary infrastructure defaults are not.
- Compose concrete adapters, policies and workflows near application entry, including native module/provider configuration. Let established framework DI create and supply managed collaborators. Objects may construct owned entities/values and DTOs; this rule does not ban ordinary `new` inside methods.
- Distinguish validated/copied values and configuration from collaborators, and per-call inputs/resources from stable dependencies. Keep request data local to a method; use per-call resources or a correctly scoped object graph. Do not retain a resource beyond its valid scope. Framework transient injection into a singleton is supported, but does not mean a fresh dependency per method call.
- Injection does not transfer cleanup ownership. The creator/framework scope keeps borrowed resources alive through awaited completion and closes what it owns.

For NestJS, preserve native constructor injection and module/provider wiring. Registered provider factories are legitimate composition callbacks; their role is to connect collaborators, while workflow methods own business sequencing. Do not rebuild the managed infrastructure graph or register every domain value as a provider. See the paired [Without NestJS / With NestJS cancellation example](references/nestjs.md).

## Protect Owned Data

Validate construction and reject invalid transitions before changing state. Use actual language privacy and detached data at constructor, adapter and caller-output boundaries, including nested mutable references. Capture operation input before an async suspension. Private fields, shallow copies, `readonly` and shallow freezing alone do not prevent alias mutation. Normalize/copy owned data, while retaining intentional collaborator identities and method receivers; never blanket-clone or freeze collaborators.

## Narrow Exceptions

Allow plain DTOs, generic pure calculation/conversion kernels and normal framework functions/components. Thin entries may translate transport data, establish composition/resource scopes and immediately delegate to a workflow method. Preserve framework UI conventions.

For React, use objects → custom Hook exposing object and display projection → function component. Keep domain truth in its object and publication/subscriptions at the framework boundary; share a feature through Context when needed. See [React with local state, Context or optional scoped Zustand](references/react.md).

Determine ownership **before** granting the pure-function exception: purity does not excuse extracting a domain rule, policy or workflow into external helpers. A domain method may call a generic rounding formula; that formula does not own pricing policy. Pipeline syntax inside a workflow method is fine. Do not wrap each formula, DTO or framework callback in an empty class.

## Verify the Boundary

Trace entry → workflow method → invariant owner → injected policy/adapters, and name any narrow exceptions. Verify construction, nested alias isolation, real use of injected doubles, independent calls/instances, callback receivers and async failures. Sequencing alone establishes no rollback, reliable delivery, retry safety or same-ID concurrency guarantee; state and test the chosen limits.

Read the [worked example and contrasts](oop-planning-examples.md) for workflow changes and the applicable [language notes](references/language-notes.md) when translating. The [runnable example contract](examples/cancellation/README.md) documents tests and failure semantics. Report commands, results and uncompiled excerpts. Tested examples and structural checks do not establish agent adherence; measure that separately.
