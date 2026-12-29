import {
  approvedDetailPaths,
  parseAdvertisingEnvironment,
  sellerRelationship,
  simulatedProviderOrigin,
} from '../src/lib/advertising/contracts.ts';
import { createHash } from 'node:crypto';
import { readFile, unlink, writeFile } from 'node:fs/promises';

const dist = new URL('../dist/', import.meta.url);
const manifestUrl = new URL('openmermaid-advertising-manifest.json', dist);
const adsTxtUrl = new URL('ads.txt', dist);
const { config, errors } = parseAdvertisingEnvironment(process.env);
if (errors.length) throw new Error(errors.join('\n'));
const { mode } = config;
if (mode === 'off') {
  try {
    await unlink(manifestUrl);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  try {
    await unlink(adsTxtUrl);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  console.log('Advertising manifest omitted for ad-off build.');
  process.exit(0);
}

const placementRoutes = approvedDetailPaths.map((p) => p.slice(1) + 'index.html');

const manifest = {
  schemaVersion: 1,
  policyVersion: config.policyVersion,
  mode,
  placements: [
    {
      id: config.placement,
      routeKinds: config.allowedRouteKinds,
      routes: placementRoutes,
      refresh: false,
    },
  ],
  ...(mode === 'agency'
    ? {
        provider: config.provider,
        publicOrigin: config.publicOrigin,
        editorOrigin: config.editorOrigin,
        accountHash: createHash('sha256')
          .update(`${config.client}:${config.slot}`, 'utf8')
          .digest('hex'),
        consentStrategy: config.consentStrategy,
        providerOrigins: [simulatedProviderOrigin],
      }
    : {}),
};

await writeFile(manifestUrl, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
if (mode === 'agency') {
  const headersUrl = new URL('_headers', dist);
  const headers = await readFile(headersUrl, 'utf8');
  const rules = approvedDetailPaths
    .flatMap((p) => [p, p + 'index.html'])
    .map((p) => p + '\n  ! Referrer-Policy\n  Referrer-Policy: strict-origin-when-cross-origin\n');
  await writeFile(headersUrl, headers + '\n' + rules.join('\n'));
  const publisherId = config.client.replace(/^ca-/u, '');
  await writeFile(
    adsTxtUrl,
    `google.com, ${publisherId}, ${sellerRelationship}, f08c47fec0942fa0\n`,
    'utf8',
  );
} else {
  try {
    await unlink(adsTxtUrl);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
}
console.log(
  `Wrote advertising manifest for ${String(placementRoutes.length)} ${mode} placement routes.`,
);
