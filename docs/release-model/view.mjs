export const title = 'Open Mermaid V2 release gates';
export const state = (v) =>
  ({
    Measure: 'V1 reference',
    Build: 'Parallel development',
    Off: 'Ad-off candidate',
    Ready: 'Simulation passed',
    Authorized: 'Launch authorized',
    Compare: 'Matched reporting periods',
    Observe: 'One stripe under observation',
    Keep: 'Retain one stripe',
  })[v.phase];
export const step = (action, from) =>
  ({
    Advance: from.phase === 'Measure' ? 'Record verified baseline' : 'Pass release checks',
    Baseline: 'Record verified baseline',
    Candidate: 'Pass release checks',
    Rehearse: 'Verify isolation, consent and rollback',
    Approve: 'Obtain provider, privacy and owner approval',
    Launch: 'Activate in approved window',
    Review: 'Review comparable traffic',
    Collect: 'Obtain enough comparable traffic',
    Rollback: 'Cancel or roll back and verify',
    Hold: 'Wait for evidence',
  })[action];
