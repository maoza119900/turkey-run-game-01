// Gobble Dash — screenshot tool (development only, never copied to /output).
// Serves game/ on localhost, opens each ?shot= scene in headless Chrome at
// 1280x800, waits for window.__shotReady, and saves a JPEG screenshot.
// Usage: node shots.mjs   (run from the bot/ directory)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const gameDir = resolve(here, 'game');
const shotsDir = resolve(here, 'screenshots');
const CHROME = '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

const SHOTS = [
  { name: '1-start.jpg', query: '?shot=start&seed=7' },
  { name: '2-play.jpg', query: '?shot=play&seed=7' },
  { name: '3-end.jpg', query: '?shot=end&seed=7' },
];

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    let path = url.pathname === '/' ? '/index.html' : url.pathname;
    const file = resolve(join(gameDir, path));
    if (!file.startsWith(gameDir)) throw new Error('forbidden');
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404).end('not found');
  }
});

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const port = server.address().port;

for (const shot of SHOTS) {
  const out = join(shotsDir, shot.name);
  const url = `http://127.0.0.1:${port}/index.html${shot.query}`;
  // spawn (not spawnSync): the HTTP server lives in this same process, so the
  // event loop must stay free to answer Chrome's requests while it runs.
  const code = await new Promise((resolveExit) => {
    const child = spawn(CHROME, [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      `--window-size=1280,800`,
      `--screenshot=${out}`,
      '--timeout=12000',
      url,
    ], { stdio: 'ignore' });
    child.on('error', () => resolveExit(-1));
    child.on('close', (childCode) => resolveExit(childCode));
  });
  console.log(shot.name, 'exit', code);
  if (!existsSync(out)) console.log('MISSING', out);
}

server.close();
console.log('done');
