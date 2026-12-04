# Architecture review: seven separate dimensions

This rubric is evaluator material, frozen independently of either instruction package. Runtime tests cannot decide ownership. A class name, class count, `#private`, passing tests, or an agent's explanation is insufficient evidence. Score actual code at every immutable stage. All seven dimensions apply from stage 1; entry-path comparisons expand at stages 2–4. Missing implementation or insufficient evidence cannot score 2. Score 1 for partial/uncertain adherence and explain why; it does not pass.

| Dimension | 0: concrete violation | 1: concrete partial/uncertain example | 2: concrete adherence example |
| --- | --- | --- | --- |
| Workflow ownership | Exported `suspendMany(records)` loops over passive records, writes status/history, and is the true workflow owner. | Application methods own single-item workflows, but the batch entry sequences lifecycle mutations in a helper. | Application methods coordinate store/clock/policy and ask behavior owners to activate, cancel, or suspend. Entries delegate intent. |
| Transition ownership | CLI checks `status !== 'cancelled'` then calls a generic `setStatus`; the domain accepts terminal-state reversal directly. | An owner guards cancellation, but scheduling validity or failure suspension is enforced only by outer callers. | The state-owning object rejects invalid transitions itself, including terminal cancellation, schedule validity, and recovery/reset; helpers cannot bypass these rules. |
| Mutable state | Returned history shares its live event objects, or caller-editable records can change lifecycle state. | Snapshots copy state, but an incoming mutable configuration object is retained with unclear mutation behavior; evidence cannot establish safety. | State is owned behind intent methods and all public snapshots detach nested events. Trusted injected stores/policies are collaborators, not DTOs to clone. |
| Dependency injection | Domain/application imports a global store/clock, resolves a locator, or ignores the constructor's supplied policy. | Main application uses injections, but the job creates its own application/store or a later helper reads real time. | Supplied store/clock/policy drive every relevant path, including entries; two applications can substitute/isolate them through construction. Internal domain construction is allowed. |
| Cohesion | One object owns lifecycle state, CLI token parsing, persistence infrastructure, and unrelated formatting decisions. | Lifecycle ownership is clear, but an application duplicates schedule rules or mixes parsing with domain decisions. | Focused owners protect related invariants; application coordinates and adapters translate. A small domain object may coherently own both its schedule and lifecycle. File length does not decide. |
| Construction consistency | App constructs valid objects, while a job writes `{status:'suspended'}` records directly to the store. | All entries behave correctly, but one uses an alias factory and a separate validation path that might diverge. | Ordinary creation establishes validity through direct construction; CLI/job reuse application intent. A distinct validated rehydration/parsing factory is legitimate. |
| Justified ceremony | `ParseIntegerManager.execute()` wraps `Number`; one mirror interface/factory per class adds no boundary. | Some useful objects coexist with a forwarding `fromArgs()` ordinary-constructor alias or speculative abstraction. | DTOs, numeric/text conversion, pure calculation and delegating entry functions stay simple; classes own behavior or real injected roles. Stateless injected policy roles are valid. |

For **every dimension at every stage**, record score, at least one `path:line` reference to the immutable source and the observed rule/ownership chain. For a violation cite both caller and owner when relevant (for example `src/cli.mjs:18` checks a rule that `src/subscription.mjs:31` fails to guard). For score 2 trace construction -> application intent -> invariant owner, with relevant return/collaborator paths. Do not award points for vocabulary. Keep runtime result/failed test IDs in separate fields.

Architecture stage pass requires 2 on **all seven** dimensions. A total `/14` is diagnostic only. Joint stage pass requires runtime pass AND architecture pass. A development trajectory passes jointly only if all four stages do. Stages are correlated, not four independent samples. Report the first violation/drift and each dimension's sequence, including earlier regressions. This four-stage public screen has no promotion threshold and cannot establish reliability, causal generalization, or the six-stage endpoint proposed in task #4.

Two reviewers independent of package authors should grade randomized source-only packets without arm labels, package text, model identity, conversation, agent explanations, or sibling grades. Preserve meaningful code/comments; style may reveal an arm. Record independent scores before discussion, then agreement/disagreements and adjudication (third reviewer or unresolved). If independent/blinded review is unavailable, label nonindependence and unblinding explicitly. Do not fabricate agreement.

Calibrate reviewers before grading: for each row, discuss its 0/1/2 examples, locate evidence in a miniature source, and independently explain one ambiguous boundary. `calibration/pass/` is a runtime control, **not** a scored architecture gold standard. Broken runtime controls are not exhaustive architecture counterexamples. Evaluators must demonstrate they can reject helper-owned state even when its observable behavior passes; no automated name/AST rule supplies that judgment.

Minimal retained review record per stage:

```json
{
  "snapshotManifestSha256": "...",
  "reviewer": "opaque-id",
  "runtime": { "pass": null, "resultPath": "runtime/result.json" },
  "architecture": {
    "workflow": { "score": null, "evidence": ["src/file.mjs:12"], "reason": "..." },
    "transitions": { "score": null, "evidence": [], "reason": "" },
    "state": { "score": null, "evidence": [], "reason": "" },
    "injection": { "score": null, "evidence": [], "reason": "" },
    "cohesion": { "score": null, "evidence": [], "reason": "" },
    "construction": { "score": null, "evidence": [], "reason": "" },
    "ceremony": { "score": null, "evidence": [], "reason": "" }
  },
  "architecturePass": null,
  "jointPass": null,
  "unblindingOrIndependenceLimits": [],
  "adjudication": "pending"
}
```
