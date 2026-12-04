// Illustrative channel policy, separate from the active -> cancelled invariant.
export class SelfServiceCancellationPolicy {
  assertAllowed(reason) {
    if (reason.tags.includes('review-required')) throw new Error('manual review required');
  }
}
