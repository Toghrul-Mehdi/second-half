// Collects the game into dist/ for a phone shell (API_URL=https://your.server) or a static site without a server (API_URL=none).
import { cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(fileURLToPath(import.meta.url), '..', '..'), dist = join(root, 'dist'), api = (process.env.API_URL || '').replace(/\/+$/, '');
if (api && api !== 'none' && !/^https?:\/\/[\w.:-]+$/.test(api)) { console.error('API_URL must look like https://game.example.com'); process.exit(1); }
rmSync(dist, { recursive: true, force: true });
cpSync(join(root, 'web'), dist, { recursive: true }); cpSync(join(root, 'game'), join(dist, 'game'), { recursive: true });
const net = join(dist, 'net.js'), src = readFileSync(net, 'utf8'), out = src.replace("const SERVER = '';", `const SERVER = '${api}';`);
if (api && out === src) { console.error('Could not set the server address in net.js'); process.exit(1); }
writeFileSync(net, out); console.log(`dist/ is ready. Server: ${api || 'the address that serves the files'}`);
