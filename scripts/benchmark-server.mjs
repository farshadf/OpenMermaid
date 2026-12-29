import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { setTimeout as delay } from 'node:timers/promises';
import { extname } from 'node:path';
import { once } from 'node:events';

const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webp': 'image/webp',
};
const chunk = 16384;

// Serve only manifest paths, with the same delay and per-response cap for
// both page and sandbox. Never intercept requests in Playwright (breaks cache).
export async function startServer(manifest, profile, rendererDelay, experiments = new Map()) {
  const assets = new Map();
  for (const file of manifest.files) {
    const mime = types[extname(file.path)];
    if (!mime) continue;
    const data = gzipSync(await readFile('dist/' + file.path));
    const path = '/' + file.path.replace(/index\.html$/u, '');
    assets.set(path, { mime, data, etag: '"' + file.sha256 + '"' });
  }
  const requests = [];
  // Experimental assets stay in memory. Never write them to a release artifact.
  for (const [path, contents] of experiments) {
    const studioAsset =
      /^\/(?:_assets\/template-catalog\.[\w-]+\.js|examples\/templates\/[\w-]+-sample-\d+\.svg|editor-examples\/[a-f0-9]{64}\.svg|_assets\/thumb-[a-f0-9]{24}\.webp)$/u.test(
        path,
      );
    if (!path.startsWith('/renderer/') && path !== '/templates/' && !studioAsset)
      throw new Error('Unexpected experiment path');
    const data = gzipSync(contents);
    assets.set(path, {
      mime: path.endsWith('/') ? types['.html'] : types[extname(path)],
      data,
      etag: '"' + createHash('sha256').update(contents).digest('hex') + '"',
    });
  }
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const asset = assets.get(path);
    if (!asset) {
      res.writeHead(404);
      res.end();
      return;
    }
    const { mime, data, etag } = asset;
    const immutable = /^\/(?:_assets|renderer\/assets)\//u.test(path);
    const cached = req.headers['if-none-match'] === etag;
    const started = performance.now();
    const record = {
      frame: path.startsWith('/renderer/') ? 'renderer' : 'page',
      asset: path,
      encodedBytes: cached ? 0 : data.length,
      status: cached ? 304 : 200,
    };
    requests.push(record);
    res.once('finish', () => {
      record.durationMs = Math.round(performance.now() - started);
    });
    const overhead =
      profile.latencyMs + (record.frame === 'renderer' && path.endsWith('.js') ? rendererDelay : 0);
    if (overhead) await delay(overhead);
    res.writeHead(record.status, {
      'Content-Type': mime,
      'Content-Encoding': 'gzip',
      'Content-Length': data.length,
      ETag: etag,
      'Cache-Control': immutable
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=0, must-revalidate',
    });
    if (cached) {
      res.end();
      return;
    }
    if (profile.mbps) {
      for (let offset = 0; offset < data.length; offset += chunk) {
        const bytes = data.subarray(offset, offset + chunk);
        const due = started + overhead + ((offset + bytes.length) * 8) / (profile.mbps * 1000);
        await delay(Math.max(0, due - performance.now()));
        if (res.destroyed) return;
        res.write(bytes);
      }
      res.end();
    } else res.end(data);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    origin: 'http://127.0.0.1:' + server.address().port,
    requests,
    close: () => server.close(),
  };
}
