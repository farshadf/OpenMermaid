const localOperator =
  location.protocol === 'http:' &&
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) &&
  !new URLSearchParams(location.search).has('snapshot');
const byId = (id) => document.getElementById(id);
const statusLine = byId('status');
const refresh = byId('refresh');
const actions = new Map([
  ['verify', ['Verify artifact', 'Compare the local build against its file manifest.']],
  ['tests', ['Run tests', 'Run the local unit test suite.']],
  [
    'staging',
    [
      'Prepare test package',
      'Replace local dist/ with a noindex test build. Requires access controls before upload.',
    ],
  ],
  [
    'build',
    [
      'Prepare release package',
      'Replace local dist/ with an indexed .org build. No upload or deployment.',
    ],
  ],
  [
    'snapshot',
    ['Export snapshot', 'Save a read-only copy locally. Upload only to an access-controlled site.'],
  ],
  ['health', ['Probe sites', 'Request the configured site and editor URLs.', true]],
  [
    'updates',
    ['Check updates', 'Look up dependency versions in the registry. No installation.', true],
  ],
  [
    'audit',
    ['Run audit', 'Check production dependencies against the registry for advisories.', true],
  ],
]);
const cards = new Map();
let token;
let timer;

refresh.hidden = byId('guide').hidden = !localOperator;
byId('network-info').textContent = localOperator
  ? 'These actions contact the listed services. Refresh status reads local results only.'
  : 'Saved results only. Opening this snapshot does not probe any service.';
if (!localOperator) {
  byId('guide').remove();
  refresh.remove();
  document.title = 'Operations snapshot · Open Mermaid';
  document.querySelector('h1').textContent = 'Read-only snapshot';
  byId('intro').textContent = 'Archived results. No actions, live monitoring or deployment.';
  statusLine.textContent = 'Reading snapshot…';
}

function element(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function fields(id, pairs) {
  byId(id).replaceChildren(
    ...pairs.flatMap(([name, value]) => [element('dt', name), element('dd', value ?? 'Unknown')]),
  );
}

function formatDate(value) {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime()) ? date.toLocaleString() : 'Unknown time';
}

function list(node, items) {
  node.replaceChildren(...items.map((item) => element('li', item)));
}

function lock(busy) {
  if (!localOperator) return;
  refresh.disabled = busy;
  for (const card of cards.values()) {
    card.querySelector('button').disabled = busy || !token;
  }
}

function render(data) {
  const { profile, running } = data;
  fields('checkout', [
    ['Version', data.version],
    ['Commit', data.commit],
    ['Working tree', typeof data.dirty === 'boolean' ? (data.dirty ? 'Modified' : 'Clean') : null],
  ]);
  fields('artifact', [
    ['Site', profile?.siteUrl],
    ['Editor', profile?.editorOrigin],
    ['Indexing', profile ? (profile.indexSite ? 'Enabled' : 'Disabled') : null],
    ['Advertising', profile?.adMode],
    ['Telemetry', profile?.telemetryMode],
    ['Files', data.files],
    ['Manifest', data.manifest ?? 'Not built'],
  ]);
  list(byId('packages'), data.packages?.length ? data.packages : ['No packages listed']);
  for (const check of data.checks) {
    const action = actions.get(check.id);
    if (!action) continue;
    const [name, help, network] = action;
    let card = cards.get(check.id);
    if (!card) {
      card = byId('check').content.firstElementChild.cloneNode(true);
      cards.set(check.id, card);
      const button = card.querySelector('button');
      if (!localOperator) button.remove();
      if (localOperator) {
        button.textContent = name;
        button.addEventListener('click', () => run(check.id));
      }
      card.querySelector('.help').textContent = help;
      byId(network ? 'network' : 'local').append(card);
    }
    card.querySelector('h3').textContent = check.label;
    const badge = card.querySelector('.badge');
    badge.dataset.state = check.status;
    badge.textContent =
      check.status === 'unknown' && check.id === 'health'
        ? 'Not probed'
        : check.status[0].toUpperCase() + check.status.slice(1);
    card.querySelector('small').textContent = check.at ? formatDate(check.at) : 'No recorded run';
    card.querySelector('details').hidden = !check.detail;
    card.querySelector('pre').textContent = check.detail;
    if (check.id === 'health') {
      list(
        card.querySelector('ul'),
        (data.health ?? []).map(
          (row) =>
            row.url +
            ' · ' +
            (row.status ? 'HTTP ' + row.status : 'Unreachable') +
            ' · ' +
            row.ms +
            ' ms',
        ),
      );
    }
    if (check.id === 'updates') {
      list(
        card.querySelector('ul'),
        (data.updates ?? []).map((row) => row.name + ' · ' + row.current + ' → ' + row.latest),
      );
    }
  }
  if (!localOperator) {
    statusLine.textContent = 'Snapshot generated: ' + formatDate(data.generatedAt);
    return;
  }
  token = data.token;
  lock(Boolean(running));
  refresh.disabled = false;
  const active = data.checks.find((check) => check.id === running);
  const message = running
    ? 'Running: ' + (active?.label ?? running)
    : 'Local server connected · Idle';
  if (statusLine.textContent !== message) statusLine.textContent = message;
  if (running) timer = setTimeout(load, 1500);
}

async function load() {
  clearTimeout(timer);
  lock(true);
  try {
    const response = await fetch(localOperator ? '/api/status' : './status.json', {
      cache: 'no-store',
      mode: 'same-origin',
      redirect: 'error',
    });
    if (!response.ok) throw Error('HTTP ' + response.status);
    render(await response.json());
    byId('error').textContent = '';
  } catch {
    token = undefined;
    lock(false);
    statusLine.textContent = localOperator
      ? 'Disconnected · Displayed results may be stale. Refresh to reconnect.'
      : 'Snapshot unavailable. Check status.json.';
  }
}

async function run(id) {
  if (!localOperator || !token || refresh.disabled || !actions.has(id)) return;
  clearTimeout(timer);
  lock(true);
  statusLine.textContent = 'Submitting local job…';
  let error;
  try {
    const result = await fetch('/api/run', {
      method: 'POST',
      mode: 'same-origin',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', 'X-Operator-Token': token },
      body: JSON.stringify({ id }),
    });
    if (result.status !== 202) error = (await result.json()).error ?? 'Job rejected.';
  } catch {
    error = 'Could not confirm submission. Check status before retrying.';
  }
  await load();
  if (error) byId('error').textContent = error;
}

refresh.addEventListener('click', load);
void load();
