# Object-Oriented Programming Skill

Agent skill for planning, implementing, extending, refactoring and reviewing a chosen object-oriented application style: small objects, explicit constructor collaborators, method-owned workflows and domain-owned invariants.

## Install

```bash
npx skills add wbusby88/oop-skill --skill object-oriented-programming -y --agent codex
```

## What It Covers

- consistent object boundaries across touched application paths
- composition near entry, scoped lifetimes and explicit dependency roles
- native NestJS class-token injection with domain-owned invariants and method-owned workflows
- private state and detached values across input, adapter and output boundaries
- narrow exceptions for pure calculations/conversions, DTOs and framework entries/UI
- plain behavior-owning objects with React Hooks, Context and optional scoped Zustand
- avoiding helper-owned workflows, locators, broad managers and class/interface ceremony

OOP is the selected policy here, not a universal superiority claim. The runnable example demonstrates behavior and its limits; improved agent adherence remains unmeasured. Historical planning and memory records describe earlier work and remain unchanged.

## Try the Example

Use Node.js 22 or later; no install or dependencies are needed. From this directory:

```bash
node examples/cancellation/main.mjs
node --test examples/cancellation/workflow.test.mjs examples/certificate-text-element.test.mjs
```

See the [example contract](examples/cancellation/README.md) for duplicate-call and partial-failure semantics, the [contrasts](oop-planning-examples.md) for ownership decisions, and the [language notes](references/language-notes.md) for translation and compilation limits.

For the same cancellation use case [without and with NestJS](references/nestjs.md), compare manual root wiring with native class-token injection, modules and a thin controller. The Nest TypeScript excerpts are **UNCOMPILED/UNEXECUTED**.

## Candidate Package Files

These 16 files form the candidate skill package, separate from historical records and any independently maintained evaluation material. The [React guide](references/react.md) includes unexecuted JSX integrations; the Node examples above remain dependency-free:

- [SKILL.md](SKILL.md)
- [README.md](README.md)
- [oop-planning-examples.md](oop-planning-examples.md)
- [references/language-notes.md](references/language-notes.md)
- [references/react.md](references/react.md)
- [references/nestjs.md](references/nestjs.md)
- [examples/cancellation/README.md](examples/cancellation/README.md)
- [examples/cancellation/main.mjs](examples/cancellation/main.mjs)
- [examples/cancellation/entry.mjs](examples/cancellation/entry.mjs)
- [examples/cancellation/cancel-subscription.mjs](examples/cancellation/cancel-subscription.mjs)
- [examples/cancellation/domain.mjs](examples/cancellation/domain.mjs)
- [examples/cancellation/policy.mjs](examples/cancellation/policy.mjs)
- [examples/cancellation/adapters.mjs](examples/cancellation/adapters.mjs)
- [examples/cancellation/workflow.test.mjs](examples/cancellation/workflow.test.mjs)
- [examples/certificate-text-element.mjs](examples/certificate-text-element.mjs)
- [examples/certificate-text-element.test.mjs](examples/certificate-text-element.test.mjs)

## Source

- Public skill name: `object-oriented-programming`
- Repository: [wbusby88/oop-skill](https://github.com/wbusby88/oop-skill)
