import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), 'site');
if (process.argv.includes('--desktop')) {
  // Release the shortcut's console as soon as the desktop host has started.
  spawn(process.execPath, [fileURLToPath(import.meta.url), '--app-host'],
    {windowsHide:true, detached:true, stdio:'ignore'}).unref();
  process.exit(0);
}
const desktop = process.argv.includes('--app-host');
const port = desktop ? 43871 : Number(process.env.LEARNING_BASE_PORT || 4186);
const url = `http://127.0.0.1:${port}/`;
const address = new URL(url);
let sessions = 0;
let idle;
function closeWhenIdle() {
  clearTimeout(idle);
  if (!sessions) idle = setTimeout(() => server.close(), 60000);
}
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.svg':'image/svg+xml', '.wav':'audio/wav', '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg' };
const server = createServer(async (req, res) => {
  try {
    if (req.headers.host !== address.host || !['GET','HEAD'].includes(req.method)) {
      res.writeHead(403).end();
      return;
    }
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Cache-Control', 'no-store');
    const pathname = decodeURIComponent(new URL(req.url, url).pathname);
    if (desktop && pathname === '/desktop-session') {
      sessions++;
      clearTimeout(idle);
      res.writeHead(200, {'Content-Type':'text/event-stream'});
      res.write(': connected\n\n');
      const heartbeat = setInterval(() => res.write(': active\n\n'), 20000);
      res.once('close', () => {
        clearInterval(heartbeat);
        sessions--;
        closeWhenIdle();
      });
      return;
    }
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
  if (desktop) {
    const edge = [process.env['ProgramFiles(x86)'],process.env.ProgramFiles,process.env.LOCALAPPDATA]
      .filter(Boolean).map(p=>resolve(p,'Microsoft/Edge/Application/msedge.exe')).find(p=>existsSync(p));
    if (edge) {
      const profile = resolve(process.env.LOCALAPPDATA,'LearningBase','Profile');
      spawn(edge, ['--app='+url,'--user-data-dir='+profile,'--no-first-run','--no-default-browser-check','--disable-background-mode'],
        {stdio:'ignore'}).unref();
      return;
    }
  }
  if (desktop || process.argv.includes('--open')) spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { detached:true, stdio:'ignore' }).unref();
};
server.on('error', async error => {
  if (error.code === 'EADDRINUSE') {
    const response = await fetch(url).catch(() => null);
    if (response?.headers.get('X-Study-Library') === '1') { open(); return; }
  }
  console.error(error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  if (desktop) closeWhenIdle();
  else console.log(url);
  open();
});
