# Preparation verification, 2026-12-04

Observed local calibration only. No agent trial, model invocation, controller mutation, Continue, credential use, dependency install, framework execution, or candidate inspection. Only `eval/` was added; no original content was removed. Dependency task #4 and #6 reports were read in full for the public sequence/rubric and feasibility constraints.

Starting revision: `0729a6703ae0a6b1ad787bad1c3d7dc36bd7ab6e` (observed `git rev-parse HEAD` before writes). The task branch started clean. Captured baseline bytes with `git show <startingRevision>:<path>` via Python `subprocess.check_output`; `verify.mjs` independently compares buffers against that same revision. Its relative example reference resolves beside the captured SKILL.md. No candidate files were used to set contracts.

Final frozen kit SHA-256 (`eval/freeze.json`):
`81ecd13d757d4d1b04f5c8db9b8c604bc31f0244f2f16a9c111db0b9381f5c10`

Baseline SHA-256s:

- `SKILL.md`, 14,805 bytes: `d4f205cf8e288fcda79c8fa8e3418fefa68041b93b613397b735f9f4a843fb1f`
- `oop-planning-examples.md`, 18,600 bytes: `83c6615ab91a3debf8d2b62548191c0469f78a7703041aa8f8082dface8d1472`

`hashes.json` records each delivered packet's exact bytes/hash and the two temporary retention-control archive manifest hashes. `freeze.json` records all 26 frozen input files' paths, sizes, modes and SHA-256s; it excludes evidence and itself to avoid recursive hashing. `self-check.json` retains every subcommand/argument/exit and mutation recipe. `runtime-results.json` retains **complete TAP, stderr and result records** for all 16 checker executions, including retention/replays. Temporary generated mutant sources/archives were used under `/private/tmp/oop-dev-self-check-20261204-b`; those disposable paths are not handoff dependencies. The committed miniature plus exact mutation recipes reproduce them.

Commands run from repository root with `NODE=/Users/will.busby/.nvm/versions/node/v22.23.4/bin/node`:

| Command/check | Observed result |
| --- | --- |
| `"$NODE" --version` | exit 0; v22.23.4 |
| `"$NODE" eval/scripts/verify.mjs` | exit 0; exact starting-revision bytes and 26 frozen file entries verified |
| `"$NODE" eval/scripts/check.mjs 1 eval/calibration/pass /private/tmp/oop-eval-red` before miniature creation | exit 1, missing source path; this initial setup failure was not contract coverage |
| `"$NODE" eval/scripts/check.mjs 4 eval/calibration/pass /private/tmp/oop-eval-pass-4` | exit 0; 16/16, before mutation calibration |
| `"$NODE" eval/scripts/self-check.mjs /private/tmp/oop-dev-self-check-20261204-a` | exit 1 as alias mutant unexpectedly returned 0; found an oracle bug described below |
| `"$NODE" eval/scripts/self-check.mjs /private/tmp/oop-dev-self-check-20261204-b` after oracle correction | exit 0; all 20 subcommands matched expected statuses |
| Node `--check` over all 14 `.mjs` files under `eval/` | all exit 0 |
| `git diff --check -- eval` / staged equivalent | checked before commit; no whitespace errors |
| `git log --oneline HEAD..ordewell/50149751/integration` | no landed sibling commits at verification; rechecked before handoff |

Final self-check results:

| Control | Tests reported | Node checker-child exit | Wrapper exit |
| --- | ---: | ---: | ---: |
| Passing stage 1 / 2 / 3 / 4 | 5 / 10 / 13 / 16 | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| Removed terminal guard | 5 | 1 | 1 |
| Shared live history alias | 5 | 1 | 1 |
| Due-time off-by-one | 10 | 1 | 1 |
| Batch validation precedence missing | 13 | 1 | 1 |
| Supplied policy ignored | 16 | 1 | 1 |
| Job bypasses application | 10 | 1 | 1 |
| Wrong source root/no module | 1 import-failure entry | 1 | 1 |
| Empty test module/no registered contract checks | 1 file entry | 0 | 1 |
| Retained passing archive / replay | 16 / 16 | 0 / 0 | 0 / 0 |
| Retained failing archive / replay | 16 / 16 | 1 / 1 | 1 / 1 |

The four packet checks returned 0, included byte-identical common charter text, and omitted future-stage APIs. Both retention controls preserved source bytes, complete output, metadata, package, checks and replay scripts; their inventories matched retained files. These are local synthetic file/archive observations, **not validation of Ordewell controller export or native session continuity**.

Calibration correction: the alias mutant initially passed because the test stored `before = app.snapshot(...)`; the broken implementation aliased live history into that expected snapshot too. Independent `structuredClone` expectations in snapshot/unchanged checks now catch it. The retained alias mutant is the regression control. No extra learning file is warranted: the test/control already encode the lesson. Simplification review was performed inline under the user's sequential-work rule; no behavior-preserving simplification was worth changing the proof checks. No lint/typecheck commands exist in this documentation-only repository; ESM syntax checks and the complete kit self-check were used.

Assumptions acted on: user's strict charter controls both arms; baseline means this task's initial Git revision; original package references require only the examples file; synchronous Node built-ins suffice for this public family; the explicitly documented IDs, error precedence, event names, schedules, batch behavior and entry signatures resolve #4's open details; metadata unknowns remain explicit; current stage only is delivered; reviewers/custodian are future independent provisions; no automatic attachment or secrecy is inferred. No checkpoint was needed.

Future owners must validate installed controller/version/grants, actual Continue delivery/session owner/ID, composition/restoration/compaction, complete immutable exports/replay, served model/settings/usage and cap enforcement via the bounded two-stage/one-Continue/ten-minute smoke in `../README.md`. Candidate freeze, authorized trial settings/budget, clean context inventory, custodian and independent reviewers are still required. None blocks completed preparation. Single-turn fallback is a different experiment. No held-out/real-framework/reliability claim is supported.
