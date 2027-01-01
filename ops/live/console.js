const byId = (id) => document.getElementById(id);
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const date = (value) => (value ? new Date(value).toLocaleString() : 'Unavailable');
const num = (value, unit = '') => (Number.isFinite(value) ? value + unit : '—');
const pct = (n) => n.toLocaleString(undefined, { style: 'percent', maximumFractionDigits: 1 });
function table(headers, rows) {
  if (!rows.length) return el('p', 'No observations available.');
  const wrap = el('div', null, 'scroll'),
    t = el('table');
  const head = t.createTHead().insertRow();
  for (const label of headers) head.append(el('th', label));
  const body = t.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const v of values) row.insertCell().textContent = v ?? '—';
  }
  wrap.append(t);
  return wrap;
}
function card(title, ...children) {
  const c = el('section', null, 'card');
  c.append(el('h2', title), ...children.map((n) => (typeof n === 'string' ? el('p', n) : n)));
  return c;
}
const nav = [...document.querySelectorAll('nav a')];
function navigate() {
  const target = nav.find((a) => a.hash === location.hash) ?? nav[0];
  for (const a of nav) {
    byId(a.hash.slice(1)).hidden = a !== target;
    if (a === target) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.querySelector('h1').textContent = target.textContent;
  document.title = target.textContent + ' · Open Mermaid Operations';
}
window.addEventListener('hashchange', navigate);
navigate();
const historyKey = 'om.ops.probes.v1';
let history = [];
try {
  const data = JSON.parse(localStorage.getItem(historyKey));
  if (Array.isArray(data))
    history = data
      .filter((x) => typeof x?.ok === 'boolean' && Number.isFinite(Date.parse(x.at)))
      .slice(-288);
} catch {
  /* Private browsing may disable storage. */
}
let evidence,
  latest,
  problem = '';
const scheduled = card('Scheduled monitoring');
byId('summary').after(scheduled);
function recent(at, minutes) {
  const age = Date.now() - Date.parse(at);
  return age >= -60000 && age < minutes * 60000;
}
function scheduledOK() {
  const m = latest?.monitor;
  return recent(m?.at, 35) && m.alerts?.length === 0 && m.history?.at(-1)?.ok === true;
}
function showScheduled() {
  const m = latest?.monitor;
  const samples = m?.history ?? [];
  scheduled.replaceChildren(
    el('h2', 'Scheduled monitoring · every 15 minutes'),
    el(
      'p',
      !m?.at
        ? 'Awaiting first scheduled result'
        : !recent(m.at, 35)
          ? 'Monitor overdue · check Hostinger cron'
          : scheduledOK()
            ? 'Healthy'
            : 'Incident detected',
      scheduledOK() ? 'good' : 'warn',
    ),
    el(
      'p',
      'Last run: ' +
        date(m?.at) +
        ' · ' +
        samples.length +
        ' samples · ' +
        samples.filter((x) => !x.ok).length +
        ' failed. Dashboard alerts only.',
    ),
    table(
      ['Time', 'Incident', 'State'],
      (m?.incidents ?? [])
        .slice(-10)
        .reverse()
        .map((x) => [date(x.at), x.message, x.state]),
    ),
  );
}
function showOverview() {
  showScheduled();
  const checks = latest?.checks ?? [];
  const rates = history.length ? pct(history.filter((r) => r.ok).length / history.length) : '—';
  const expiries = checks.map((r) => Date.parse(r.expiresAt)).filter(Number.isFinite);
  const days = expiries.length ? Math.floor((Math.min(...expiries) - Date.now()) / 86400000) : null;
  const stats = [
    [
      'Endpoints',
      latest ? checks.filter((r) => r.ok).length + ' / ' + checks.length : '—',
      latest?.ok,
    ],
    ['Sample success', rates],
    ['Shortest TLS validity', num(days, ' days'), days === null ? undefined : days >= 14],
    ['Release candidate', evidence?.version ?? '—'],
  ];
  byId('summary').replaceChildren(
    ...stats.map(([k, v, ok]) => {
      const s = el('div', null, 'stat');
      s.append(el('small', k), el('b', v, ok === undefined ? '' : ok ? 'good' : 'warn'));
      return s;
    }),
  );
  byId('health').replaceChildren(
    table(
      ['Endpoint', 'Result', 'Expected', 'Time', 'Certificate expires'],
      checks.map((c) => [
        c.url,
        c.status || 'Unreachable',
        c.expected,
        num(c.ms, ' ms'),
        date(c.expiresAt),
      ]),
    ),
  );
  const strip = el('div', null, 'strip');
  for (const r of history) {
    const b = el('span', null, r.ok ? 'good' : 'warn');
    b.title = date(r.at) + (r.ok ? ' · Passed' : ' · Failed');
    strip.append(b);
  }
  byId('history').replaceChildren(
    el('p', history.length + ' samples · ' + history.filter((x) => !x.ok).length + ' failed'),
    strip,
    table(
      ['Checked', 'Outcome'],
      history
        .slice(-5)
        .reverse()
        .map((r) => [date(r.at), r.ok ? 'Passed' : 'Failed']),
    ),
  );
  const alerts = [
    problem,
    ...(!scheduledOK() ? ['Check scheduled monitoring.'] : []),
    ...(latest?.monitor?.alerts ?? []),
    ...(latest?.alerts ?? []),
    ...(evidence?.alerts ?? []),
  ].filter(Boolean);
  byId('alerts').replaceChildren(
    ...(alerts.length
      ? alerts.map((a) => el('p', a, 'warn'))
      : [el('p', latest && evidence ? 'No reported alerts.' : 'Waiting for checks.')]),
  );
  byId('headers').replaceChildren(
    table(
      ['Endpoint', 'HSTS', 'CSP', 'No sniff', 'Referrer'],
      checks.map((c) => [
        c.url,
        ...['hsts', 'csp', 'nosniff', 'referrer'].map((k) => (c.headers[k] ? 'Pass' : 'Check')),
      ]),
    ),
  );
}
function remember() {
  try {
    localStorage.setItem(historyKey, JSON.stringify(history));
  } catch {
    byId('error').textContent = 'Check history is available only in this tab.';
  }
}
byId('clear').onclick = () => {
  history = [];
  remember();
  showOverview();
};
const adLab = card('Stripe performance', 'Waiting for evidence…');
const adHealth = card('Advertising checks', 'Waiting for live checks…');
const decision = el('h3'),
  mode = el('p'),
  checks = el('div'),
  rehearsal = el('p'),
  saved = el('output');
const settings = el('div', null, 'insight-grid');
const manual = [
  ['AdSense site status', ['Getting ready', 'Ready', 'Requires review', 'Needs attention']],
  ['European regulations', ['Draft saved', 'Published and tested', 'Not configured']],
  ['US state regulations', ['Draft saved', 'Published and tested', 'Not configured']],
  ['Auto ads', ['Not verified', 'Confirmed off', 'Enabled']],
  ['Seller record and privacy disclosures', ['Not reviewed', 'Verified']],
  ['Hostinger CSP and cache isolation', ['Not tested', 'Verified']],
  ['Regional consent, GPC and withdrawal', ['Not tested', 'Verified']],
  ['Live provider performance and network review', ['Not tested', 'Verified']],
  ['Hostinger emergency stop and restore', ['Not tested', 'Verified']],
];
const inputs = manual.map(([label, options]) => {
  const select = el('select'),
    field = el('label', label);
  for (const option of options) select.add(new Option(option, option));
  field.append(select);
  settings.append(field);
  return select;
});
let boundKey,
  proof,
  labPassed = false;
const reset = el('button', 'Reset local checklist');
const stopInfo = el('details');
stopInfo.append(
  el('summary', 'Emergency shutdown procedure'),
  el(
    'p',
    'If advertising appears unexpectedly, rename .openmermaid-stripe outside the public document root in Hostinger. Verify the X-OM-Stripe header and ad loader are absent on both a guide and template. Restore the matching rollback.htaccess as the public .htaccess, then purge caches and check the editor.',
  ),
  el(
    'p',
    'This dashboard cannot read the private switch or stop in-flight requests. Disable serving in AdSense separately if necessary.',
  ),
);
const readiness = card(
  'Advertising readiness',
  mode,
  decision,
  rehearsal,
  checks,
  stopInfo,
  el('h3', 'Account and launch checklist'),
  'Initial account status and drafts were reported by the owner. Changes stay in this browser for this release. They do not publish messages, change AdSense or authorize activation.',
  settings,
  saved,
  reset,
);
byId('advertising').prepend(readiness, adHealth, adLab);
function summarize() {
  const pages = ['home', 'guide', 'template', 'editor'].map((name) => latest?.adPages?.[name]);
  const age = Date.now() - Date.parse(latest?.checkedAt);
  const current = age >= -60000 && age < 600000;
  const clean =
    current &&
    pages.every(
      (p, i) => p?.ownership === (i === 0) && p.loader === false && p.stripes === 0 && !p.release,
    );
  const unexpected = pages.some((p) => p?.loader || p?.stripes > 0 || p?.release);
  const expected = latest?.expected ?? 'off';
  const active =
    current &&
    proof?.release === expected &&
    /^[a-f0-9]{64}$/.test(expected) &&
    pages.every(
      (p, i) =>
        p &&
        p.ownership === (i === 0) &&
        ([1, 2].includes(i)
          ? p.release === expected && p.choices && p.loader && p.stripes === 1
          : !p.loader && !p.stripes && !p.release),
    );
  const fresh = (at) => Date.now() >= Date.parse(at) && Date.now() - Date.parse(at) < 7 * 86400000;
  const gates = [
    [
      'Origin health · last 10 minutes',
      current && latest?.ok === true && latest.checks.every((c) => c.ok === true),
    ],
    ['Scheduled monitor · last 35 minutes', scheduledOK()],
    ['Ownership and placement samples', active || (clean && expected === 'off')],
    ['Local shutdown and rollback · last 7 days', !!proof && fresh(proof.at)],
    ['Matched lab performance', labPassed && fresh(evidence?.advertising?.at)],
    [
      'Security and release evidence',
      !!proof &&
        !evidence?.dirty &&
        evidence?.alerts?.length === 0 &&
        evidence.registry?.audit?.high === 0 &&
        evidence.registry.audit.critical === 0 &&
        fresh(evidence.generatedAt),
    ],
  ];
  const remaining =
    inputs.filter((s) => s.selectedIndex !== 1).length + gates.filter(([, ok]) => !ok).length;
  const emergency = expected === 'emergency' || (unexpected && !active);
  const degraded =
    !current || !scheduledOK() || !latest?.ok || (!active && (!clean || expected !== 'off'));
  const state = emergency
    ? 'Emergency stop'
    : degraded
      ? 'Degraded'
      : active
        ? 'Active'
        : remaining
          ? 'Disabled'
          : 'Ready for review';
  mode.textContent =
    state +
    ' · ' +
    (emergency
      ? clean
        ? 'Samples clear. Confirm shutdown in Hostinger.'
        : 'Check the emergency procedure now.'
      : active
        ? 'Matching page markup, not proof of fill or consent.'
        : 'No activation controls here.');
  mode.className = emergency || degraded ? 'warn' : 'good';
  decision.className = remaining ? 'warn' : 'good';
  decision.textContent = active
    ? 'Active placement · review consent and delivery in AdSense'
    : remaining
      ? 'Activation blocked · ' + remaining + ' checks outstanding'
      : 'Ready for owner review · no activation authorized';
  checks.replaceChildren(
    el(
      'p',
      active
        ? 'Observed the expected release on both detail pages.'
        : unexpected
          ? 'Unexpected ad markup detected. Review shutdown procedure.'
          : clean
            ? 'No ads detected in four samples. Live switch state unverified.'
            : 'Ad-free state not confirmed. Live switch state unverified.',
      clean ? 'good' : 'warn',
    ),
    table(
      ['Automatic checks', 'Result'],
      gates.map(([label, ok]) => [label, ok ? 'Passed' : 'Review']),
    ),
  );
}
function bindReadiness(data) {
  proof = data?.stripe;
  labPassed = data?.advertising?.passed === true;
  rehearsal.textContent = proof
    ? 'Staged ' +
      data.version +
      ' · ' +
      proof.release.slice(0, 12) +
      ' · policy ' +
      proof.policy +
      ' · ' +
      proof.scenarios +
      ' simulated scenarios passed, ' +
      proof.routes +
      ' routes restored byte for byte · ' +
      date(proof.at) +
      '.'
    : 'No verified candidate for the deployed release.';
  const key = proof ? 'om.ops.launch.v1.' + proof.release : null;
  if (key !== boundKey) {
    boundKey = key;
    reset.disabled = !key;
    inputs.forEach((s) => {
      s.disabled = !key;
      s.selectedIndex = 0;
    });
    saved.textContent = key
      ? 'Owner-reported starting values · no local edits'
      : 'Editing paused until release verification is available.';
    if (key)
      try {
        const entry = JSON.parse(localStorage.getItem(key));
        if (
          entry &&
          Array.isArray(entry.values) &&
          entry.values.length === inputs.length &&
          inputs.every((_, i) => manual[i][1].includes(entry.values[i]))
        ) {
          inputs.forEach((s, i) => {
            s.value = entry.values[i];
          });
          saved.textContent = 'Local update · ' + date(entry.at);
        }
      } catch {
        saved.textContent = 'Local data unavailable. Check storage settings.';
      }
  }
  summarize();
}
for (const input of inputs)
  input.onchange = () => {
    if (!boundKey) return;
    const at = new Date().toISOString();
    try {
      localStorage.setItem(boundKey, JSON.stringify({ at, values: inputs.map((s) => s.value) }));
      saved.textContent = 'Local update · ' + date(at);
    } catch {
      saved.textContent = 'Not saved. Browser storage unavailable.';
    }
    summarize();
  };
reset.onclick = () => {
  if (!boundKey || !confirm('Remove local checklist edits for this release?')) return;
  try {
    localStorage.removeItem(boundKey);
  } catch {
    saved.textContent = 'Could not clear storage.';
    return;
  }
  boundKey = undefined;
  bindReadiness(evidence);
};
bindReadiness(null);
setInterval(() => {
  summarize();
  showOverview();
  if (latest && (!recent(latest.checkedAt, 10) || !scheduledOK()))
    byId('notice').textContent = 'Review alerts · refresh checks for the latest status';
}, 60000);
function showAdHealth() {
  const rows = ['home', 'guide', 'template', 'editor'].map((name) => {
    const p = latest?.adPages?.[name];
    if (!p) return [name, '—', '—', '—', 'Unavailable'];
    const enabled = ['guide', 'template'].includes(name) && /^[a-f0-9]{64}$/.test(latest.expected);
    const ok =
      p.ownership === (name === 'home') &&
      (enabled
        ? p.loader &&
          p.stripes === 1 &&
          p.choices &&
          p.release === latest.expected &&
          proof?.release === p.release
        : !p.loader && p.stripes === 0 && !p.release);
    return [
      name,
      p.ownership ? 'Present' : 'Absent',
      p.loader ? 'Detected' : 'Absent',
      p.stripes,
      ok ? 'Expected' : 'Investigate',
    ];
  });
  adHealth.replaceChildren(
    el('h2', 'Placement health'),
    el(
      'p',
      'Live HTML checks. Consent and regional opt-outs require independent testing. Delivery and earnings come from the imported AdSense report.',
    ),
    table(['Sample', 'Ownership', 'Loader', 'Stripes', 'Status'], rows),
  );
  if (rows.some((r) => r[4] !== 'Expected'))
    problem += ' Placement checks need review. Check Advertising.';
}
function showEvidence(e) {
  const lab = e.advertising;
  adLab.replaceChildren(el('h2', 'Stripe performance · local simulation'));
  if (lab?.rows?.length)
    adLab.append(
      el(
        'p',
        date(lab.at) +
          ' · ' +
          (lab.passed ? 'Within lab budgets' : 'Review budget overrun') +
          ' · Three runs per layout. Median LCP and maximum summed layout shift. No Google traffic.',
      ),
      table(
        ['Page', 'Width', 'Off LCP', 'Stripe LCP', 'Off shift', 'Stripe shift'],
        lab.rows.map((r) => [
          r.path.split('/')[1],
          r.width,
          r.baseMs + ' ms',
          r.testMs + ' ms',
          r.baseShift,
          r.testShift,
        ]),
      ),
    );
  else adLab.append(el('p', 'No matched baseline for this artifact.'));
  const labs = el('div'),
    select = el('select');
  const routes = [...new Set(e.lighthouse.map((x) => x.route))].sort();
  for (const route of routes) select.add(new Option(route, route));
  const label = el('label', 'Route');
  label.append(select);
  const draw = () =>
    labs.replaceChildren(
      table(
        ['Measured', 'Source', 'Device', 'Perf.', 'A11y', 'Practices', 'SEO', 'LCP', 'CLS', 'TBT'],
        e.lighthouse
          .filter((x) => x.route === select.value)
          .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
          .map((x) => [
            date(x.at),
            x.source,
            x.device ?? 'unknown',
            x.performance,
            x.accessibility,
            x.bestPractices,
            x.seo,
            num(x.lcpMs == null ? null : Math.round(x.lcpMs), ' ms'),
            x.cls,
            num(x.tbtMs, ' ms'),
          ]),
      ),
    );
  select.onchange = draw;
  draw();
  byId('performance').replaceChildren(
    card(
      'Lighthouse history',
      'Local lab runs exclude indexing checks. Live runs include them. TBT is a lab metric, not field INP.',
      label,
      labs,
    ),
    card(
      'Core Web Vitals · field p75',
      'Aggregate CrUX observations only. No visitor-level telemetry is collected.',
      table(
        ['Period', 'Origin', 'Device', 'LCP', 'INP', 'CLS'],
        e.crux.map((x) => [
          date(x.at),
          x.route,
          x.device,
          num(x.lcpMs, ' ms'),
          num(x.inpMs, ' ms'),
          x.cls,
        ]),
      ),
    ),
  );
  const releases = card(
    'Release inventory',
    'Deployed records describe the original upload, not current file integrity. The first release received a separate robots.txt update on both sites. Local packages are not proof of deployment.',
  );
  for (const r of e.releases) {
    const d = el('details');
    d.append(
      el(
        'summary',
        r.kind +
          ' · ' +
          (r.version ?? 'Version unknown') +
          ' · ' +
          (r.packageId ?? r.manifest).slice(0, 12),
      ),
      el('p', 'Recorded: ' + date(r.at) + ' · Files: ' + (r.files ?? '—')),
      el('p', 'Package: ' + (r.packageId ?? '—')),
      el('p', 'Manifest: ' + r.manifest),
      el('p', 'Commit: ' + (r.commit ?? '—')),
    );
    releases.append(d);
  }
  byId('releases').replaceChildren(
    releases,
    card(
      'Update and rollback',
      'Run pnpm dashboard in the trusted checkout, then open 127.0.0.1:4380. Verify the selected package before staging an update or rollback. Review both roots before deploying. Remote shell access and publishing are not available here.',
      el('code', 'Checkout: ' + e.commit),
    ),
  );
  const audit = e.registry.audit;
  byId('risk').replaceChildren(
    card(
      'Production dependencies',
      'Registry check: ' + date(e.registry.at),
      audit
        ? table(
            ['Critical', 'High', 'Moderate', 'Low'],
            [[audit.critical, audit.high, audit.moderate, audit.low]],
          )
        : 'No audit available.',
    ),
    card(
      'Container scans',
      table(
        ['Image', 'Scanned', 'Critical', 'High', 'Medium', 'Low'],
        e.images.map((x) => [x.name, date(x.at), x.critical, x.high, x.medium, x.low]),
      ),
    ),
    card(
      'Available dependency updates',
      e.registry.updates?.length === 0
        ? 'No updates reported.'
        : table(
            ['Package', 'Installed', 'Latest'],
            (e.registry.updates ?? []).map((x) => [x.name, x.current, x.latest]),
          ),
    ),
  );
  byId('stamp').textContent =
    'Release and audit evidence generated ' +
    date(e.generatedAt) +
    ' · Health checks are live. Usage and advertising reports stay in this browser.';
}
byId('security').append(
  card('Response headers', Object.assign(el('div'), { id: 'headers' })),
  Object.assign(el('div'), { id: 'risk' }),
);
async function get(path) {
  const res = await fetch(path, {
    cache: 'no-store',
    mode: 'same-origin',
    redirect: 'error',
    headers: { 'X-OpenMermaid-Ops': 'health' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw Error('HTTP ' + res.status);
  return res.json();
}
const liveUsage = card('Published template uses', 'Waiting for the catalogue…');
byId('usage').prepend(liveUsage);
async function refresh() {
  if (byId('refresh').disabled) return;
  byId('refresh').disabled = true;
  byId('notice').textContent = 'Checking origins…';
  byId('error').textContent = '';
  const [health, data] = await Promise.allSettled([get('./health.php'), get('./evidence.json')]);
  try {
    problem = '';
    latest = null;
    if (health.status === 'fulfilled' && health.value?.checks?.length === 4) {
      latest = health.value;
      history = [...history, { at: latest.checkedAt, ok: latest.ok }].slice(-288);
      remember();
    } else problem = 'Health check unavailable. Check the login and probe service.';
    if (data.status === 'fulfilled' && data.value.schemaVersion === 1) {
      showEvidence(data.value);
      evidence = data.value;
    } else problem += ' Evidence refresh failed. Previous results may be stale.';
    try {
      const { parseCounts } = await import('./insights.js');
      const snapshot = parseCounts(JSON.stringify(latest?.usage));
      const rows = Object.entries(snapshot.counts).sort((a, b) => b[1] - a[1]);
      liveUsage.replaceChildren(
        el('h2', 'Published template uses'),
        el('p', 'Through the previous UTC day · ' + date(snapshot.generatedAt)),
        rows.length
          ? table(
              ['Template', 'Reported uses'],
              rows.map(([slug, n]) => [slug, n + '+']),
            )
          : el('p', 'No template has reached the publication threshold of 20 prior-day reports.'),
      );
    } catch {
      liveUsage.replaceChildren(
        el('h2', 'Published template uses'),
        el('p', 'Live counts unavailable or stale.'),
      );
    }
    bindReadiness(
      data.status === 'fulfilled' && data.value.schemaVersion === 1 ? data.value : null,
    );
    showAdHealth();
    showOverview();
    byId('notice').textContent = latest
      ? 'Hostinger origin checks · ' +
        date(latest.checkedAt) +
        ' · ' +
        (latest.ok && scheduledOK() && !problem && !evidence?.alerts?.length
          ? 'All passed'
          : 'Review alerts')
      : 'Live checks unavailable';
    byId('error').textContent = problem;
  } catch {
    bindReadiness(null);
    byId('error').textContent = 'Unexpected report format. Check the operator package.';
  } finally {
    byId('refresh').disabled = false;
  }
}
byId('refresh').onclick = refresh;
setInterval(() => {
  if (byId('auto').checked && !document.hidden) refresh();
}, 300000);
showOverview();
refresh();
import('./insights.js')
  .then((m) => m.insights(byId('usage'), byId('advertising')))
  .catch(() => {
    for (const id of ['usage', 'advertising'])
      byId(id).textContent = 'Report tools unavailable. Reload the console.';
  });
