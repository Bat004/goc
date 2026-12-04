import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
  '.wasm': 'application/wasm',
  '.pf_meta': 'application/octet-stream',
};

export type Handler = (req: IncomingMessage, res: ServerResponse) => boolean | Promise<boolean>;

/** Serveur statique minimal (dev et audit) : sert outDir sous basePath, avec 404.html. */
export function createStaticServer(root: string, basePath: string, extra?: Handler): Server {
  return createServer(async (req, res) => {
    if (extra && (await extra(req, res))) return;
    const url = new URL(req.url ?? '/', 'http://localhost');
    let pathname = decodeURIComponent(url.pathname);
    if (!pathname.startsWith(basePath)) {
      res.writeHead(302, { location: basePath }).end();
      return;
    }
    pathname = pathname.slice(basePath.length);
    const file = normalize(join(root, pathname));
    if (!file.startsWith(root + sep) && file !== root) {
      res.writeHead(403).end();
      return;
    }
    try {
      let target = file;
      const info = await stat(target);
      if (info.isDirectory()) {
        if (!pathname.endsWith('/') && pathname !== '') {
          res.writeHead(301, { location: `${basePath}${pathname}/` }).end();
          return;
        }
        target = join(target, 'index.html');
      }
      const body = await readFile(target);
      res.writeHead(200, { 'content-type': TYPES[extname(target)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
    } catch {
      // Lire 404.html avant d'écrire les en-têtes : pendant un build, dist/ peut être vide un instant.
      const page = await readFile(join(root, '404.html')).catch(() => undefined);
      if (res.headersSent) return;
      if (page) res.writeHead(404, { 'content-type': TYPES['.html']! }).end(page);
      else res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('404');
    }
  });
}
