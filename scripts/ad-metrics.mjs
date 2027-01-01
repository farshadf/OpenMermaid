import assert from 'node:assert/strict';
export const limits = { shifts: 0.1, delta: 0.01, lcp: 2500 };

export async function observeMetrics(page) {
  await page.addInitScript(() => {
    window.lab = { lcp: 0, shifts: 0 };
    for (const type of ['largest-contentful-paint', 'layout-shift']) {
      if (!PerformanceObserver.supportedEntryTypes.includes(type)) throw Error(type);
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (type === 'layout-shift') window.lab.shifts += entry.value;
          else window.lab.lcp = entry.startTime;
        }
      }).observe({ type, buffered: true });
    }
  });
}
export function summarizeMetrics(samples) {
  assert.equal(samples.length, 36);
  for (const sample of samples)
    assert(
      sample.lcp > 0 &&
        Number.isFinite(sample.lcp) &&
        Number.isFinite(sample.shifts) &&
        sample.shifts >= 0,
    );
  const rows = [];
  for (const { path, width } of samples.filter((s) => !s.agency && !s.run)) {
    const subset = (agency) =>
      samples.filter((s) => s.path === path && s.width === width && s.agency === agency);
    const summarize = (group) => ({
      lcp: group.map((s) => s.lcp).sort((a, b) => a - b)[1],
      shifts: Math.max(...group.map((s) => s.shifts)),
    });
    for (const agency of [false, true])
      assert.deepEqual(
        subset(agency).map((s) => s.run),
        [0, 1, 2],
      );
    const off = summarize(subset(false)),
      simulated = summarize(subset(true));
    rows.push({ path, width, off, simulated });
  }

  assert.equal(rows.length, 6);
  for (const { off, simulated } of rows) {
    assert(
      Math.max(off.shifts, simulated.shifts) <= limits.shifts &&
        simulated.shifts - off.shifts <= limits.delta,
      'Shift budget exceeded',
    );
    assert(Math.max(off.lcp, simulated.lcp) <= limits.lcp, 'LCP budget exceeded');
  }

  return rows;
}
