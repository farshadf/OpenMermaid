import test from 'node:test';
import assert from 'node:assert/strict';
import { plan } from './ad-review.mjs';
import { attachChoices } from '../ops/ads/choices.mjs';
import { adEvidence } from './ops-evidence.mjs';
test('lab report rejects stale bindings and signals excessive shift', () => {
  const control = 'a'.repeat(64);
  const rows = ['/guides/flowcharts/', '/templates/flowchart-starter/'].flatMap((path) =>
    [390, 710, 1440].map((width) => ({
      path,
      width,
      off: { lcp: 150, shifts: 0 },
      simulated: { lcp: 180, shifts: 0 },
    })),
  );
  const report = { control, candidate: 'b'.repeat(64), at: new Date().toISOString(), rows };
  assert.equal(adEvidence(report, control).passed, true);
  assert.equal(adEvidence(report, control, 'c'.repeat(64)), null);
  assert.equal(adEvidence(report, control, report.candidate).passed, true);
  assert.equal(adEvidence(report, 'c'.repeat(64)), null);
  rows[0].simulated.shifts = 0.02;
  assert.equal(adEvidence(report, control).passed, false);
  rows.pop();
  assert.equal(adEvidence(report, control), null);
});

test('manual plan cannot activate serving or target editor or indexes', () => {
  const client = 'ca-pub-7777777777777777';
  const config = plan(client);
  assert.equal(config.slot, null);
  assert.equal(config.serving, false);
  assert.equal(config.autoAds, false);
  assert.equal(config.refresh, false);
  assert.equal(config.routes.length, 44);
  for (const route of config.routes) assert.match(route, /^\/(guides|templates)\/[a-z0-9-]+\/$/u);
  for (const id of ['', '1234567890', 'unit', '1"', '0']) assert.throws(() => plan(client, id));
  assert.throws(() => plan('ca-pub-1234567890123456'));
});
test('privacy choices wait for a loaded applicable CMP and never infer permission', () => {
  const scope = { location: { origin: 'https://app.openmermaid.org' } },
    button = {};
  scope.top = scope;
  attachChoices(scope, button);
  assert.equal(scope.googlefc, undefined);
  scope.location.origin = 'https://openmermaid.org';
  let update,
    revoked = 0;
  scope.__tcfapi = (event, version, cb) => {
    assert.equal(event, 'addEventListener');
    assert.equal(version, 0);
    update = cb;
  };
  attachChoices(scope, button);
  const fc = scope.googlefc;
  fc.showRevocationMessage = () => revoked++;
  fc.callbackQueue.shift().CONSENT_API_READY();
  for (const result of [
    null,
    { cmpStatus: 'error', gdprApplies: true },
    { cmpStatus: 'loaded', gdprApplies: false },
  ]) {
    update(result, true);
    button.onclick();
    assert.equal(fc.callbackQueue.length, 0);
  }
  update({ cmpStatus: 'loaded', gdprApplies: true }, true);
  assert.equal(button.hidden, false);
  button.onclick();
  fc.callbackQueue.shift()();
  assert.equal(revoked, 1);
  update(null, false);
  assert.equal(button.hidden, true);
});
