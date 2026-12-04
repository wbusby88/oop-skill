# Collaborator substitution and isolation

Keep every prior contract and caller working. Add tests that construct two applications with separate stores and fake clocks, using policies suspending at one versus three failures. Verify the supplied policy receives each incremented failure count exactly once on valid `recordFailure` calls, is not consulted for other operations/rejected transitions, and that each application's events use its own supplied clock. Recover and retry to verify the count reset.

Substitute collaborators solely through the existing constructor, without production-module edits for a particular fake, globals, or network. Interleave operations on the same ID in the two stores and verify no cross-application state or clock/policy leakage. Exercise the existing CLI and job with supplied application substitutes and propagate their results/errors. No new production interface is required. Preserve all earlier behavior and tests.
