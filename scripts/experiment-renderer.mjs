import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';

// Executed only in a loopback experiment, inside the ordinary opaque sandbox.
// Classic scripts avoid module CORS permissions. No eval, blobs or extra CSP.
function bootstrap(files, fullPath) {
  const installed = new Map();
  const modules = new Map();
  const loading = new Map();
  window.registerChunk = (key, factory) => installed.set(key, factory);
  function require(key) {
    if (!modules.has(key)) {
      const mod = { exports: {} };
      modules.set(key, mod);
      installed.get(key)(mod, mod.exports, require, load);
    }
    return modules.get(key).exports;
  }
  function script(path) {
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = path;
      el.onload = resolve;
      el.onerror = () => {
        window.chunkFailed = true;
        reject(new Error('Chunk unavailable'));
      };
      document.head.append(el);
    });
  }
  async function load(key) {
    if (!Object.hasOwn(files, key)) throw new Error('Unknown chunk');
    await Promise.all(
      files[key].map((path) => {
        if (!loading.has(path)) loading.set(path, script(path));
        return loading.get(path);
      }),
    );
    return require(key);
  }
  let full;
  function fallback() {
    full ??= script(fullPath).then(() => window.fullMermaid.default);
    return full;
  }
  // Delegate detection and real errors to the pinned package. A transport
  // failure retries the same operation once against the complete API.
  window.probe = async () => {
    let selected;
    let configuration;
    try {
      selected = (await load('./mermaid.js')).default;
    } catch {
      selected = await fallback();
    }
    async function run(operation, ...args) {
      if (!full && operation === 'parse') {
        try {
          selected.detectType(args[0]);
        } catch {
          selected = await fallback();
          selected.initialize(configuration);
        }
      }
      try {
        return await selected[operation](...args);
      } catch (error) {
        if (full || !window.chunkFailed) throw error;
        selected = await fallback();
        selected.initialize(configuration);
        return selected[operation](...args);
      }
    }
    return {
      initialize(config) {
        configuration = config;
        selected.initialize(config);
      },
      parse: (...args) => run('parse', ...args),
      render: (...args) => run('render', ...args),
    };
  };
}
const digest = (s) => createHash('sha256').update(s).digest('hex');
const common = {
  bundle: true,
  platform: 'browser',
  target: 'es2022',
  minify: true,
  charset: 'utf8',
  legalComments: 'none',
  define: { 'process.env.NODE_ENV': '"production"' },
  write: false,
};

export async function prototype() {
  const html = await readFile('dist/renderer/index.html', 'utf8');
  const control = await build({
    ...common,
    format: 'iife',
    stdin: {
      contents:
        "import { startRendererFrame } from './src/lib/rendering/frame-runtime';\nvoid startRendererFrame();",
      loader: 'ts',
      sourcefile: 'openmermaid-renderer-entry.ts',
      resolveDir: process.cwd(),
    },
  });
  if (
    !html.includes('/renderer/assets/runtime.' + digest(control.outputFiles[0].contents) + '.js')
  ) {
    throw Error(
      'Release renderer and local source or dependency lock differ. Rebuild before testing.',
    );
  }
  const assets = new Map();
  const add = (bytes, label = 'chunk') => {
    const path = '/renderer/assets/' + label + '.' + digest(bytes) + '.js';
    assets.set(path, bytes);
    return path;
  };
  const api = { contents: 'export {default} from "mermaid"', resolveDir: process.cwd() };
  const full = await build({ ...common, stdin: api, format: 'iife', globalName: 'fullMermaid' });
  const fullPath = add(full.outputFiles[0].contents, 'full');
  const result = await build({
    ...common,
    stdin: api,
    format: 'esm',
    metafile: true,
    splitting: true,
    outdir: 'experiment',
    entryNames: 'mermaid',
    chunkNames: '[name]-[hash]',
  });
  const factories = new Map();
  const roots = new Set(['./mermaid.js']);
  for (const output of result.outputFiles) {
    const name = basename(output.path);
    const key = './' + name;
    const meta = result.metafile.outputs['experiment/' + name];
    for (const child of meta.imports.filter((i) => i.kind === 'dynamic-import'))
      roots.add('./' + basename(child.path));
    const dependencies = meta.imports
      .filter((i) => i.kind === 'import-statement')
      .map((i) => './' + basename(i.path));
    const input = output.text.replace(/import\("(\.\/[\w-]+\.js)"\)/gu, 'load("$1")');
    if (input.includes('import(')) throw Error('Unresolved dynamic import');
    const { code } = await transform(input, {
      format: 'cjs',
      target: 'es2022',
      minify: true,
      charset: 'utf8',
      legalComments: 'none',
    });
    const body =
      'registerChunk(' + JSON.stringify(key) + ',(module,exports,require,load)=>{' + code + '});';
    factories.set(key, { body, dependencies, users: new Set() });
  }
  // Bundle the static dependency closure directly into the entry. Other
  // modules with identical sets of consumers can share one network request.
  function visit(key, root) {
    const module = factories.get(key);
    if (module.users.has(root)) return;
    module.users.add(root);
    for (const child of module.dependencies) visit(child, root);
  }
  for (const root of roots) visit(root, root);
  const files = Object.fromEntries([...roots].map((root) => [root, []]));
  let shared = '';
  const groups = new Map();
  for (const { users, body } of factories.values()) {
    if (users.has('./mermaid.js')) shared += body;
    else {
      const group = [...users].sort().join(',');
      groups.set(group, (groups.get(group) ?? '') + body);
    }
  }
  for (const [group, body] of groups) {
    const path = add(body);
    for (const root of group.split(',')) files[root].push(path);
  }
  // Substitute only the SDK binding in a private copy of the real frame.
  const frame = await readFile('src/lib/rendering/frame-runtime.ts', 'utf8');
  const modified = frame.replace(
    /const mermaidModule = await import\('mermaid'\);\s*const mermaid = mermaidModule.default;/u,
    'const mermaid = await window.probe();',
  );
  if (modified === frame) throw Error('Frame binding changed');
  const entry = await build({
    ...common,
    format: 'iife',
    stdin: {
      contents: modified + '\nvoid startRendererFrame();',
      loader: 'ts',
      resolveDir: process.cwd() + '/src/lib/rendering',
    },
  });
  const runtime = add(
    '(' +
      bootstrap.toString() +
      ')(' +
      JSON.stringify(files) +
      ',' +
      JSON.stringify(fullPath) +
      ');\n' +
      shared +
      '\n' +
      entry.outputFiles[0].text,
    'runtime',
  );
  const next = html.replace(/\/renderer\/assets\/runtime\.[a-f0-9]{64}\.js/u, runtime);
  if (html === next) throw Error('Missing renderer entry');
  assets.set('/renderer/', next);
  return { assets, files };
}
