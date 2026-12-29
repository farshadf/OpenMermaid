import { readFile, readdir, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { build } from 'esbuild';

const dist = new URL('../dist/', import.meta.url);
const assets = new URL('_assets/', dist);
const errors = [];

async function filesRecursively(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const resolved = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await filesRecursively(resolved)));
    else files.push(resolved);
  }
  return files;
}

async function sizeReport(files) {
  let raw = 0;
  let gzip = 0;
  for (const file of files) {
    const contents = await readFile(file);
    raw += contents.byteLength;
    gzip += gzipSync(contents, { level: 9 }).byteLength;
  }
  return { raw, gzip };
}

function enforce(label, report, limits) {
  if (report.raw > limits.raw) {
    errors.push(
      `${label} raw size ${report.raw.toLocaleString()} exceeds ${limits.raw.toLocaleString()} bytes`,
    );
  }
  if (report.gzip > limits.gzip) {
    errors.push(
      `${label} gzip size ${report.gzip.toLocaleString()} exceeds ${limits.gzip.toLocaleString()} bytes`,
    );
  }
  console.log(
    `${label}: ${report.raw.toLocaleString()} raw / ${report.gzip.toLocaleString()} gzip bytes`,
  );
}

let assetFiles = [];
try {
  assetFiles = await filesRecursively(assets.pathname);
} catch {
  errors.push('Built asset directory is unavailable; run the production build first.');
}

const applicationJavaScript = assetFiles.filter((file) => file.endsWith('.js'));
const applicationCss = assetFiles.filter((file) => file.endsWith('.css'));
enforce('Editor application JavaScript', await sizeReport(applicationJavaScript), {
  raw: 1_200_000,
  gzip: 360_000,
});
enforce('Application CSS', await sizeReport(applicationCss), { raw: 180_000, gzip: 35_000 });

const bootstrap = assetFiles.filter((file) => /\/VitalsBootstrap\.[^/]+\.js$/u.test(file));
if (bootstrap.length !== 1) {
  errors.push('Expected one local Web Vitals bootstrap.');
} else {
  // Inspect the built import graph, including shared chunks. Measure original
  // files, not the analysis bundle, counting each file once per navigation.
  const { metafile } = await build({
    absWorkingDir: assets.pathname,
    entryPoints: bootstrap,
    bundle: true,
    format: 'esm',
    metafile: true,
    write: false,
  });
  const eager = new Set([path.relative(assets.pathname, bootstrap[0])]);
  for (const file of eager) {
    for (const dependency of metafile.inputs[file].imports) {
      if (dependency.kind !== 'dynamic-import') eager.add(dependency.path);
    }
  }
  const deferred = Object.keys(metafile.inputs).filter((file) => !eager.has(file));
  if (!deferred.some((file) => /^web-vitals\.[^/]+\.js$/u.test(file))) {
    errors.push('The local Web Vitals library must be reachable and deferred.');
  }
  const fromAssets = (file) => path.join(assets.pathname, file);
  enforce('Local Web Vitals bootstrap', await sizeReport([...eager].map(fromAssets)), {
    raw: 6_000,
    gzip: 2_500,
  });
  enforce('Deferred local Web Vitals runtime', await sizeReport(deferred.map(fromAssets)), {
    raw: 25_000,
    gzip: 8_000,
  });
}

const templateCatalogueRuntime = assetFiles.filter((file) =>
  /\/template-catalogue\.[^/]+\.js$/u.test(file),
);
if (templateCatalogueRuntime.length !== 1) {
  errors.push('Expected exactly one page-only template catalogue runtime chunk.');
} else {
  const { metafile } = await build({
    absWorkingDir: assets.pathname,
    entryPoints: templateCatalogueRuntime,
    format: 'esm',
    bundle: true,
    metafile: true,
    write: false,
  });
  const eager = new Set(
    templateCatalogueRuntime.map((file) => path.relative(assets.pathname, file)),
  );
  for (const file of eager) {
    for (const dependency of metafile.inputs[file].imports) {
      if (dependency.kind !== 'dynamic-import') eager.add(dependency.path);
    }
  }
  if (
    [...eager].some((file) =>
      /diagram-finder|template-catalog\.|GuidedSession|\w+Sessions/u.test(file),
    )
  ) {
    errors.push('Finder, picker data and customization must not load with the catalogue.');
  }
  enforce(
    'Template catalogue interaction',
    await sizeReport([...eager].map((file) => path.join(assets.pathname, file))),
    {
      raw: 30_000,
      gzip: 10_000,
    },
  );
}

try {
  const frame = await readFile(new URL('renderer/index.html', dist), 'utf8');
  const [, runtime] = frame.match(
    /data-runtime="\/(renderer\/assets\/runtime\.[a-f0-9]{64}\.js)"/u,
  );
  const rendererPath = new URL(runtime, dist);
  await stat(rendererPath);
  enforce('Isolated full Mermaid renderer', await sizeReport([rendererPath.pathname]), {
    raw: 4_000_000,
    gzip: 1_100_000,
  });
} catch {
  errors.push('Missing isolated renderer runtime.');
}

if (errors.length > 0) {
  console.error(`Bundle budget checks failed:\n- ${errors.join('\n- ')}`);
  process.exit(1);
}

console.log('Bundle budgets passed.');
