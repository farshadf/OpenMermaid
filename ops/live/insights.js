// Import-only operator views. Never read documents or call a collector/provider here.
export const catalogVersion = '11.16.1-v6';
export const templateIds = [
  'flowchart',
  'sequence',
  'class',
  'state',
  'er',
  'journey',
  'gantt',
  'pie',
  'quadrant',
  'requirement',
  'gitgraph',
  'info',
  'event-modeling',
  'swimlane',
  'treeview',
  'ishikawa',
  'venn',
  'wardley',
  'cynefin',
  'railroad',
  'railroad-ebnf',
  'railroad-abnf',
  'railroad-peg',
  'sankey',
  'xychart',
  'block',
  'packet',
  'kanban',
  'architecture',
  'mindmap',
  'timeline',
  'c4',
  'radar',
  'treemap',
]
  .map((id) => id + '-starter')
  .concat([
    'incident-triage-recipe',
    'api-retry-recipe',
    'release-gate-recipe',
    'release-gantt-recipe',
    'oauth-code-recipe',
    'order-schema-recipe',
    'sign-in-sequence',
    'sign-in-decisions',
    'sign-in-architecture',
    'session-lifecycle',
    'purchase-approval',
    'employee-onboarding',
    'support-routing',
    'refund-decision',
    'customer-journey',
    'deployment-pipeline',
    'rollback-decision',
    'data-import',
    'team-structure',
    'project-milestones',
  ]);
const buckets = new Set([20, 50, 1_000_000_000]);
for (let base = 100; base < 1_000_000_000; base *= 10) {
  for (const factor of [1, 2.5, 5]) buckets.add(base * factor);
}
const header = 'month,currency,pageViews,impressions,clicks,earnings';
const policies = new Map([
  ['off', 'No placement'],
  ['guide-detail', 'Approved guide details only'],
  ['template-detail', 'Approved template details only'],
  ['both', 'Both approved detail groups'],
]);
const ageLimit = 48 * 60 * 60 * 1000;

function exact(value, fields) {
  return (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === fields.length &&
    fields.every((key) => Object.hasOwn(value, key))
  );
}

export function parseCounts(text, now = Date.now()) {
  if (new TextEncoder().encode(text).length > 16384) throw Error('Limit: 16 KiB.');
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw Error('Paste a complete JSON count snapshot.');
  }
  if (
    !exact(value, ['schemaVersion', 'catalogVersion', 'generatedAt', 'counts']) ||
    value.schemaVersion !== 1 ||
    value.catalogVersion !== catalogVersion ||
    !value.counts ||
    typeof value.counts !== 'object' ||
    Array.isArray(value.counts)
  ) {
    throw Error(
      'Expected only the published template counts for catalogue ' + catalogVersion + '.',
    );
  }
  const time = Date.parse(value.generatedAt);
  if (
    !Number.isFinite(time) ||
    new Date(time).toISOString() !== value.generatedAt ||
    time > now ||
    time < now - ageLimit
  ) {
    throw Error('Use an ISO UTC snapshot generated within the last 48 hours.');
  }
  for (const [id, count] of Object.entries(value.counts)) {
    if (!templateIds.includes(id) || !buckets.has(count)) {
      throw Error('Only known templates with published count buckets (20+) are accepted.');
    }
  }
  return value;
}

export function parseMonths(text, now = Date.now()) {
  if (typeof text !== 'string' || text.length > 16384) throw Error('Limit: 16,384 characters.');
  const [heading, ...lines] = text.trim().split(/\r?\n/u);
  if (heading !== header || lines.length < 1 || lines.length > 120) {
    throw Error('Use the example header and 1–120 monthly rows.');
  }
  const months = new Set();
  let currency;
  const rows = lines.map((line, index) => {
    const cells = line.split(',');
    const [month, code, views, impressions, clicks, earnings] = cells;
    if (
      cells.length !== 6 ||
      !/^20\d\d-(0[1-9]|1[0-2])$/u.test(month) ||
      month > new Date(now).toISOString().slice(0, 7) ||
      months.has(month) ||
      !/^[A-Z]{3}$/u.test(code) ||
      (currency && currency !== code) ||
      ![views, impressions, clicks].every((n) => /^\d{1,10}$/u.test(n)) ||
      Number(clicks) > Number(impressions) ||
      !/^\d{1,9}(?:\.\d{1,2})?$/u.test(earnings)
    ) {
      throw Error(
        'Check row ' + (index + 2) + ': use unique months, one currency and nonnegative numbers.',
      );
    }
    currency = code;
    months.add(month);
    return {
      month,
      currency,
      views: Number(views),
      impressions: Number(impressions),
      clicks: Number(clicks),
      cents: Math.round(Number(earnings) * 100),
    };
  });
  return rows.sort((a, b) => a.month.localeCompare(b.month));
}

export function csv(rows) {
  return (
    [
      header,
      ...rows.map((r) =>
        [r.month, r.currency, r.views, r.impressions, r.clicks, (r.cents / 100).toFixed(2)].join(
          ',',
        ),
      ),
    ].join('\n') + '\n'
  );
}

export function totals(rows) {
  const sum = (field) => rows.reduce((n, row) => n + row[field], 0);
  const views = sum('views'),
    impressions = sum('impressions'),
    clicks = sum('clicks');
  const revenue = sum('cents') / 100;
  return {
    views,
    impressions,
    clicks,
    revenue,
    rpm: views ? (revenue * 1000) / views : null,
    ctr: impressions ? (clicks * 100) / impressions : null,
  };
}

export function validateDraft(value) {
  if (
    !exact(value, ['publisher', 'slot', 'policy']) ||
    typeof value.publisher !== 'string' ||
    !/^ca-pub-\d{16}$/u.test(value.publisher) ||
    /^ca-pub-0+$/u.test(value.publisher)
  )
    throw Error('Use ca-pub- followed by 16 digits.');
  if (
    typeof value.slot !== 'string' ||
    (value.slot !== '' && (!/^\d{1,20}$/u.test(value.slot) || /^0+$/u.test(value.slot)))
  ) {
    throw Error('Ad unit must be 1–20 digits.');
  }
  if (!policies.has(value.policy) || (value.policy !== 'off' && !value.slot)) {
    throw Error('Choose a valid placement and supply the ad unit for it.');
  }
  return value;
}

export function proposal(value) {
  const { publisher, slot, policy } = validateDraft(value);
  return {
    schemaVersion: 1,
    policyVersion: '2026-12-28',
    mode: 'off',
    provider: 'google-adsense',
    publisher,
    slot: slot || null,
    proposedPlacement: policy === 'off' ? null : 'content-stripe',
    proposedRouteKinds:
      policy === 'off' ? [] : policy === 'both' ? ['guide-detail', 'template-detail'] : [policy],
    requiresReview: true,
  };
}

function el(tag, ...children) {
  const node = document.createElement(tag);
  node.append(...children);
  return node;
}
function box(name, ...children) {
  const node = el('div', ...children);
  node.className = 'insight-' + name;
  return node;
}
function card(root, name, intro) {
  const node = el('section', el('h2', name), el('p', intro));
  node.className = 'card';
  root.append(node);
  return node;
}
function action(name, handler) {
  const button = el('button', name);
  button.type = 'button';
  button.addEventListener('click', handler);
  return button;
}
function download(name, text) {
  const link = el('a');
  link.download = name;
  link.href = URL.createObjectURL(
    new Blob([text], { type: name.endsWith('.csv') ? 'text/csv' : 'application/json' }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function chart(label, columns, data, maximum) {
  const table = el('table', el('caption', label));
  const row = table.createTHead().insertRow();
  for (const title of columns) {
    const th = el('th', title);
    th.scope = 'col';
    row.append(th);
  }
  const body = table.createTBody();
  for (const [name, value, ...cells] of data) {
    const r = body.insertRow();
    const first = el('th', name);
    first.scope = 'row';
    r.append(first);
    const meter = el('meter');
    meter.max = Math.max(1, maximum);
    meter.value = value;
    meter.setAttribute('aria-hidden', 'true');
    r.insertCell().append(meter, ' ', cells.shift());
    for (const cell of cells) r.insertCell().textContent = cell;
  }
  const frame = box('scroll', table);
  frame.tabIndex = 0;
  frame.setAttribute('role', 'region');
  frame.setAttribute('aria-label', label);
  return frame;
}

// Each panel owns one replaceable local record. Validate even on reload.
function record(
  panel,
  id,
  fields,
  read,
  parse,
  draw,
  reset,
  saveLabel,
  exportLabel,
  saveFile,
  serialize = JSON.stringify,
) {
  const key = 'openmermaid.ops.' + id + '.v1';
  const output = box('status');
  output.setAttribute('role', 'status');
  const view = el('div');
  const exporter = action(exportLabel, () => {
    try {
      const saved = load();
      if (!saved) throw Error('Missing record');
      saveFile(saved);
    } catch {
      output.textContent = 'No valid saved data. Import or save first.';
    }
  });
  function load() {
    const raw = localStorage.getItem(key);
    return raw ? parse(raw) : null;
  }
  function render(value) {
    exporter.disabled = !value;
    view.replaceChildren(value ? draw(value) : el('p', 'Nothing saved in this browser.'));
  }
  const save = action(saveLabel, () => {
    const raw = read();
    let value;
    try {
      value = parse(raw);
    } catch (error) {
      output.textContent = error.message;
      return;
    }
    try {
      if (localStorage.getItem(key) && !confirm('Replace the saved ' + id + ' in this browser?'))
        return;
      localStorage.setItem(key, serialize(value));
    } catch {
      output.textContent = 'Browser storage unavailable. Nothing saved.';
      return;
    }
    render(value);
    output.textContent = 'Saved in this browser only.';
  });
  const clear = action('Clear ' + id, () => {
    if (!confirm('Remove the saved ' + id + ' and unsaved edits from this browser?')) return;
    try {
      localStorage.removeItem(key);
    } catch {
      output.textContent = 'Storage unavailable. Could not clear.';
      return;
    }
    reset();
    render(null);
    output.textContent = 'Cleared.';
  });
  panel.append(view, fields, box('actions', save, exporter, clear), output);
  try {
    render(load());
  } catch {
    render(null);
    output.textContent = 'Saved data is unavailable, expired or invalid. Replace or clear it.';
  }
}

function paste(label, example) {
  const input = el('textarea');
  input.rows = 4;
  input.maxLength = 16384;
  input.spellcheck = false;
  input.autocomplete = 'off';
  input.placeholder = example;
  const field = el('label', label, input);
  return { field, input };
}
function fixed(value) {
  return value === null ? '—' : value.toFixed(2);
}

export function insights(usageElement, adsElement) {
  const usage = card(
    usageElement,
    'Compare a saved snapshot',
    'No visitor tracking. Paste an aggregate template-counts JSON snapshot, not events. Published figures are lower bounds, not users. Only this browser stores the latest import.',
  );
  const { field, input } = paste(
    'Count snapshot · ' + catalogVersion + ' · last 48 hours',
    JSON.stringify({
      schemaVersion: 1,
      catalogVersion,
      generatedAt: 'ISO UTC timestamp',
      counts: { 'flowchart-starter': 20 },
    }),
  );
  record(
    usage,
    'counts',
    field,
    () => input.value,
    parseCounts,
    (value) => {
      const entries = Object.entries(value.counts).sort((a, b) => b[1] - a[1]);
      input.value = JSON.stringify(value, null, 2);
      return el(
        'div',
        el('p', 'Reported at ' + value.generatedAt),
        entries.length
          ? chart(
              'Reported template uses',
              ['Template', 'Uses'],
              entries.map(([name, count]) => [name, count, count.toLocaleString() + '+']),
              entries[0][1],
            )
          : el('p', 'No published counts in this snapshot.'),
      );
    },
    () => {
      input.value = '';
    },
    'Import counts',
    'Export counts',
    (v) => download('counts.json', JSON.stringify(v, null, 2)),
  );

  const ads = card(
    adsElement,
    'AdSense reporting',
    'Manual monthly aggregates only. No linked account. Paste one row per month, one currency, without grouping separators. Exports contain saved data only.',
  );
  const monthly = paste('Monthly CSV · include header', header + '\n2026-01,USD,1200,950,8,7.25');
  ads.append(el('p', el('code', header)));
  record(
    ads,
    'report',
    monthly.field,
    () => monthly.input.value,
    parseMonths,
    (rows) => {
      monthly.input.value = csv(rows);
      const summary = totals(rows);
      return el(
        'div',
        el('h3', rows[0].currency + ' ' + fixed(summary.revenue) + ' earnings'),
        el(
          'p',
          summary.views.toLocaleString() +
            ' page views · ' +
            summary.impressions.toLocaleString() +
            ' impressions · ' +
            summary.clicks.toLocaleString() +
            ' clicks · Page RPM ' +
            fixed(summary.rpm) +
            ' · CTR ' +
            (summary.ctr === null ? '—' : fixed(summary.ctr) + '%'),
        ),
        chart(
          'Monthly performance · ' + rows[0].currency,
          ['Month', 'Earnings', 'Page views', 'Impressions', 'Clicks', 'Page RPM', 'CTR'],
          rows.map((row) => {
            const t = totals([row]);
            return [
              row.month,
              row.cents,
              fixed(t.revenue),
              row.views,
              row.impressions,
              row.clicks,
              fixed(t.rpm),
              t.ctr === null ? '—' : fixed(t.ctr) + '%',
            ];
          }),
          Math.max(...rows.map((row) => row.cents)),
        ),
      );
    },
    () => {
      monthly.input.value = '';
    },
    'Import report',
    'Export report',
    (v) => download('adsense.csv', csv(v)),
    csv,
  );

  const draft = card(
    adsElement,
    'Placement proposal',
    'Local draft only. Ads remain off. One stripe at most on reviewed public detail pages. No editor, automatic ads or network calls. Never enter credentials.',
  );
  const publisher = el('input'),
    slot = el('input'),
    policy = el('select');
  for (const input of [publisher, slot]) input.autocomplete = 'off';
  publisher.placeholder = 'ca-pub- followed by 16 digits';
  slot.inputMode = 'numeric';
  for (const [value, label] of policies) {
    const option = el('option', label);
    option.value = value;
    policy.append(option);
  }
  const fields = box(
    'grid',
    el('label', 'Public publisher ID', publisher),
    el('label', 'Ad unit ID (optional when off)', slot),
    el('label', 'Proposed inventory', policy),
  );
  record(
    draft,
    'draft',
    fields,
    () =>
      JSON.stringify({
        publisher: publisher.value.trim(),
        slot: slot.value.trim(),
        policy: policy.value,
      }),
    (raw) => validateDraft(JSON.parse(raw)),
    (value) => {
      publisher.value = value.publisher;
      slot.value = value.slot;
      policy.value = value.policy;
      return el(
        'p',
        'Saved draft: ' + policies.get(value.policy) + '. Separate release approval required.',
      );
    },
    () => {
      publisher.value = '';
      slot.value = '';
      policy.value = 'off';
    },
    'Save draft',
    'Export proposal',
    (v) => download('proposal.json', JSON.stringify(proposal(v), null, 2)),
  );
}
