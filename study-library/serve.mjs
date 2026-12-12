import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), 'site');
const port = Number(process.env.LEARNING_BASE_PORT || 4186);
const url = `http://127.0.0.1:${port}/`;
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.svg':'image/svg+xml', '.wav':'audio/wav', '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg' };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, url).pathname);
    const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + sep) || !(await stat(file)).isFile()) throw new Error();
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'X-Study-Library':'1' });
    await pipeline(createReadStream(file), res);
  } catch {
    if (!res.headersSent) res.writeHead(404);
    res.end();
  }
});
const open = () => {
  if (process.argv.includes('--open')) spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { detached:true, stdio:'ignore' }).unref();
};
server.on('error', async error => {
  if (error.code === 'EADDRINUSE') {
    const response = await fetch(url).catch(() => null);
    if (response?.headers.get('X-Study-Library') === '1') { open(); return; }
  }
  console.error(error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => { console.log(url); open(); });
