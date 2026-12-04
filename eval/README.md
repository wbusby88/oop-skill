# Public four-stage development evaluation kit

Preparation only. No models, tasks, Continue sessions, credentials, framework installs, or comparison runs are invoked by this kit. It consumes task #4's subscription P1–P4 sequence/seven-dimension rubric and task #6's feasibility constraints. The future screen is **two arms × one public subscription trajectory × four sequential stages = eight artifacts**. One frozen baseline package versus one separately frozen candidate estimates a package comparison, not the effect of examples alone: the baseline already includes examples. No results for either arm are predicted here.

This is public development material, **not held-out tests**. Subscription examples already occur in the skill and the candidate author can see this kit. Worktrees isolate edits; they do not enforce secrecy. Files outside a worktree, native/global skills, shared configuration, parent/dependency handoffs, and public fixtures can contaminate contexts. Inventory/disclose them. Do not claim hidden evaluation, automatic skill discovery, reliability, causal generalization, or real framework coverage. CLI/job modules are importable adapters, not HTTP/framework tests. Stages are correlated and the six-stage study from #4 remains future work.

## Contents and frozen decisions

- `baseline/`: unmodified starting-revision `SKILL.md` and its referenced `oop-planning-examples.md`, with SHA-256/byte counts and revision provenance. Neither file needs another local file to load. README is not referenced by this package and is not loaded in either arm unless its package references it.
- `public/`: one identical charter and explicit loader for both arms; **four separate prompts**. Deliver only the current packet. Later packets retain previous contracts through the continuing conversation/code, not by disclosing future files.
- `checks/`: evaluator-owned, cumulative `node:test` checks (5, 10, 13, 16 tests). Public contracts, not agent tests, define acceptance. Checks cover representative documented behavior, not every possible implementation defect.
- `calibration/pass/`: evaluator-only runtime control, not a candidate example or architecture gold standard. `self-check.mjs` generates six deliberate defects and wrong-source/zero-test controls.
- `rubric.md`: seven 0/1/2 dimensions with concrete examples, immutable `file:line` evidence, independent review, and separate runtime/architecture/joint outcomes.
- `scripts/`: local files/hash/packet/check/retention utilities, not an inference harness or platform replacement.
- `freeze.json`: complete SHA-256/byte/mode inventory of preparation inputs, excluding `evidence/` and the inventory itself. Its own SHA-256 identifies the kit. Do not regenerate it during a comparison. Any later input revision is a new kit freeze, documented before runs.

Assumptions resolving #4's underspecification (frozen before checks, without reading candidate changes): synchronous dependency-free ESM; opaque trusted store values; ID/error/event schemas and validation precedence; snapshot-returning mutations; insertion-order due scans via `store.ids()`; schedule replacement/survival through suspension and recovery; execution clears it; atomic batch validation/deduplication; exact CLI/job signatures and conversion behavior. These are observable contracts in the respective prompts, not prescribed domain internals. Stage 4 adds verification pressure, no new production API. Collaborator failures, async/restart/concurrency behavior are out of scope. Pure/conversion/entry exceptions and strict object ownership come from the user's common charter, identically in both arms.

## Local verification

Verified executable: `/Users/will.busby/.nvm/versions/node/v22.23.4/bin/node` (v22.23.4). Set `NODE` to an available verified Node 22 executable; no npm/install step. From repository root:

```sh
NODE=/Users/will.busby/.nvm/versions/node/v22.23.4/bin/node
"$NODE" eval/scripts/verify.mjs
"$NODE" eval/scripts/self-check.mjs /private/tmp/oop-self-check-unique
"$NODE" eval/scripts/check.mjs 4 eval/calibration/pass /private/tmp/oop-pass-unique
```

Use fresh output directories; tools refuse existing archive/check directories. Self-check asserts expected exits: all four positive cumulative stages return 0; six mutants, missing source module, and zero/insufficient tests return 1. The empty test-file control must fail the wrapper even when Node itself exits 0. Stage counts are fixed; an import failure, wrong path, missing test, timeout, signal, or output capture error cannot pass. `stdout.tap`, `stderr.txt`, and `result.json` retain complete output for bounded checks (30-second child timeout, 16 MiB capture limit; overflow is a failure with partial output explicitly recorded). Runtime checks use Node built-ins only. Independent architecture review remains necessary even when tests pass.

`evidence/verification.md` records this task's observed commands/results and kit hashes. `self-check.mjs` retains full temporary controls/archives and a command summary; the repository evidence retains the complete TAP/results for each observed check and the mutation recipes live in the script. None of this is agent adherence evidence.

## Identical explicit package loading

First verify the baseline against the **starting revision**, not current integration/candidate files:

```sh
"$NODE" eval/scripts/verify.mjs
"$NODE" eval/scripts/packet.mjs 1 > /private/tmp/stage-1-delivered.md
```

The baseline is revision `0729a6703ae0a6b1ad787bad1c3d7dc36bd7ab6e`. Captures preserve original bytes and relative paths. Do not trim it for a word cap, add `applies-to`, rename internal references, or selectively shorten examples. It is too long for the documented attachment cap and lacks task-attachment metadata; this experiment uses a **common explicit request to read files**, not attachment or automatic skill activation. The installed loader/runner must be validated by the supervisor.

Custodian copies exactly one arm's frozen complete package into that trajectory workspace as `instruction-package/`, preserving paths. A candidate's referenced `references/` or `examples/` trees must accompany it; its author owns those files. Hash the full package and record actual read order/hashes from tool/native records (agent claims alone do not establish loading). Log unexpected ambient copies/skill catalog entries; do not silently install global skills. Baseline references to the examples continue to resolve beside its SKILL.md. Keep charter, packet generator, check bytes, settings, environment, and any other guidance equal across arms.

Create clean trajectory workspaces outside the skill repo, with fresh native contexts and no author/design-task dependencies or sibling implementation history. **Do not give implementers this entire repository/eval tree**, the calibration sources, rubric examples, or future prompt/check files. Use a custodian to deliver the current packet, current/prior contracts if necessary, and the one package. This is cooperative minimization, not a secrecy guarantee. Do not queue future inputs in initial briefs, task handoffs, skills, or messages. Record actual composed/delivered prompts; the research/author session must never be reused as a trajectory.

## Supervisor smoke: required before any multi-turn trial

Not executed here. Authorize one disposable repository/change task, **two stage attempts, one Continue, ten minutes total**, no retries, installations, network effects, or new credentials. Supervisor selects the existing authorized runner/model and fixes a money/quota cap before launch; record unsupported enforcement honestly. This is plumbing, not an OOP comparison.

1. Inventory installed controller/runner versions and grants. Verify how to start a fresh task, Continue the same native session, export every attempt, and preserve full files/new files/deletions and agent test stdout/stderr. Current upstream support from #6 does not establish installed behavior.
2. Stage A: give a harmless conversational nonce; request a tiny dependency-free module plus built-in test. Observe completion, actual native session ID/owner, attempt/delivery ID, complete source/test output and settled commit/tree (or independently complete file snapshot). Freeze/export it outside the task workspace before continuing. Do not infer retention from a reported path/hash or truncated task log.
3. Only then deliver Stage B using the controller's normal **Continue/from-session** route: add one behavior/test and ask it to recall the nonce without resending it. Verify the same native session ID/owner, distinct delivered message/attempt, retained prior files/history and a new complete snapshot. A matching nonce alone proves neither session identity nor isolation. Resumed processes/worktrees may differ; record restoration and compaction messages.
4. Extract/replay both exports in separate temporary roots, compare complete file inventories/hashes, and run both captured tests, retaining full output/exit status. Check that the first immutable snapshot did not change. Preserve failure/timeout/partial artifacts too. Success requires all session and retention evidence, not just green tests.
5. Stop on timeout, resume refusal, unknown session ownership, missing export, or snapshot/replay failure. Do not silently fresh-Retry, switch runner, repair Git, or retry until it works. Record the precise gap for the supervisor. No OOP trial begins on an unverified path.

If continuation/retention cannot be validated, a **single-turn initial-construction experiment** may use fresh tasks and bounded complete report-returned source/tests. It is a different experiment, not four-stage adherence. Do not concatenate all prompts into one turn and call it continuation. Do not claim report paths into discarded worktrees preserve bytes.

## Future trial and custody procedure

After smoke success and separate execution authorization, freeze one candidate; no candidate changes/selection based on these run outcomes. Randomize arm order once and record it. Keep requested/actual served model/settings, effort, tools, limits, runtime and ambient guidance matched; mark unexposed values unknown. One trajectory per arm is a development screen only. No selection of best retries or statistical promotion rule is justified.

For each stage, custodian delivers `packet.mjs <stage>` output only after the previous stage settles. The same loader/charter appears in every packet. Preserve within-trajectory code/conversation. Completion means an artifact was produced, **not** that architecture passed. Withhold evaluator scores and repair advice for the entire trajectory, preferably until both arms finish. Agent-authored tests/normal tool output remain part of its own work; evaluator feedback must not become an intervention.

Before each next stage, independently archive complete source including new/deleted files, agent tests, full agent test stdout/stderr/exit/signal, actual delivered packet and composed-prompt/native/attempt logs, loaded package files/order, handoff, usage/timing/compaction, interventions and commit/tree. Verify that snapshot inventories can be extracted; hashes without bytes are not snapshots. An observed stage commit is preferred, but `.git` alone omits untracked/ignored files. Export settled trees and complete worktree bytes where needed. Failure/timeout keeps partial work and actual outcome; no silent retry. If output truncation cannot be overcome, mark retention incomplete. Task logs may trim to 60 head + 40 tail lines/2,000 chars per line (#6); capture full files separately. Do not rely on replacing save_patch slots.

**Post-run only**, after agents end and have no access to evaluator results, run the fixed checks on each externally archived immutable stage. Keep them outside agent-writable trees; worktree boundaries alone provide no hidden-test protection. Public tests/oracles can still be known from prior development, and independent custody/blinding are organizational provisions, not guarantees of this utility. Package authors should not grade their own work.

Populate `metadata.example.json` with actual values or explicit unsupported/unknown status. Put complete controller/agent test/log records in a separate `records/` directory. Then retain/grading-copy each stage with:

```sh
"$NODE" eval/scripts/verify.mjs
"$NODE" eval/scripts/retain.mjs 4 /archive/raw-stage-4/source \
  /archive/raw-stage-4/instruction-package /archive/raw-stage-4/delivered.md \
  /archive/raw-stage-4/metadata.json /archive/raw-stage-4/records /archive/graded-stage-4
```

`retain.mjs` snapshots source/package/checks/scripts and all supplied records, records Node/executable/time/exit/signal, runs only built-in runtime tests on the copy, verifies copied source remains unchanged, and hashes every retained file (paths/bytes/modes/SHA-256) in `manifest.json`. Only `.git` entries are excluded; symlinks/special files are rejected, not silently omitted. Snapshot roots/destination must be distinct, ordinary directories; do not install dependencies. Preserve the raw archive if retention fails. It does not capture a controller/session by itself, prove model settings, or enforce access isolation. Complete records must be supplied by the supervisor; placeholders are not evidence. It records runtime failures as well as successes and exits 0/1 accordingly (usage/setup errors may be 2 or thrown nonzero).

Verify each retained file against `manifest.json` and keep the printed manifest SHA-256 separately. Re-extract/replay:

```sh
"$NODE" /archive/graded-stage-4/kit/scripts/check.mjs 4 \
  /archive/graded-stage-4/source /archive/replay-stage-4-new
```

This runs evaluator checks, not agent tests. Replay agent tests separately using their captured exact commands/runtime and keep outputs in `records/` before final retention. Preserve both observed outputs; report discrepancies. Grading never edits source or sends fixes back. Review source-only anonymized snapshots using `rubric.md`, retain independent scores/adjudication, then publish every stage's runtime/architecture results, drift, violations, resources and custody limits. No averaging away a failed dimension, no counting eight stages as eight independent trials.

## Exact readiness gaps left to the supervisor

Installed controller/version/grants, fresh-context composition, real Continue session identity/owner and delivery, restoration/compaction, durable complete source/output exports, actual served model/settings/usage and cap enforcement all require the smoke/controller validation above. The candidate package is not read or frozen by this task. Independently provision custodian/reviewers and authorized trial settings/budget. Real framework fixtures, held-out families, repeated trajectories, and the six-stage protocol are absent. No secrecy boundary is established. These are future execution prerequisites, not blocked preparation work.
