// Candidate footer control only. Never interpret CMP readiness as ad consent.
export function attachChoices(scope, button) {
  button.hidden = true;
  if (scope.location.origin !== 'https://openmermaid.org' || scope.top !== scope) return;
  const fc = (scope.googlefc ??= {});
  const queue = (fc.callbackQueue ??= []);
  queue.push({
    CONSENT_API_READY() {
      scope.__tcfapi?.('addEventListener', 0, (data, ok) => {
        button.hidden = !(
          ok &&
          data?.gdprApplies === true &&
          data.cmpStatus === 'loaded' &&
          typeof fc.showRevocationMessage === 'function'
        );
      });
    },
  });
  button.onclick = () => {
    if (!button.hidden) queue.push(() => fc.showRevocationMessage());
  };
}
