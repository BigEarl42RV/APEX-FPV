/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { WebSocket } from 'ws';

function runStep(label: string, cmd: string, args: string[]): void {
  const start = performance.now();
  process.stdout.write(`• ${label}... `);
  const res = spawnSync(cmd, args, {
    cwd: process.cwd(),
    stdio: 'pipe',
    encoding: 'utf-8',
  });
  const ms = (performance.now() - start).toFixed(0);
  if (res.status !== 0) {
    console.log(`FAILED (${ms} ms)`);
    if (res.stdout) console.error(res.stdout);
    if (res.stderr) console.error(res.stderr);
    process.exit(res.status ?? 1);
  }
  console.log(`OK (${ms} ms)`);
}

function getEphemeralPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (!addr || typeof addr === 'string') {
        srv.close(() => reject(new Error('Failed to allocate test port')));
        return;
      }
      const port = addr.port;
      srv.close(() => resolve(port));
    });
  });
}

async function waitForHealth(baseUrl: string, timeoutMs = 10000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`${baseUrl}/api/health`);
      if (r.ok) return;
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`Production server did not become healthy within ${timeoutMs}ms`);
}

async function verifyProductionBundleAndServer(): Promise<void> {
  console.log('\n=== STRATUM FPV PRODUCTION BUILD & DEPLOYMENT CHECK ===\n');

  runStep('TypeScript typecheck (tsc --noEmit)', 'npx', ['tsc', '--noEmit']);
  runStep('Full production build (vite build + esbuild server.ts)', 'npm', ['run', 'build']);

  const distDir = path.resolve(process.cwd(), 'dist');
  const serverJs = path.resolve(process.cwd(), 'server.js');
  assert.ok(fs.existsSync(path.join(distDir, 'index.html')), 'dist/index.html missing');
  assert.ok(fs.existsSync(path.join(distDir, 'sw.js')), 'dist/sw.js missing');
  assert.ok(fs.existsSync(path.join(distDir, 'manifest.webmanifest')), 'dist/manifest.webmanifest missing');
  assert.ok(fs.existsSync(serverJs), 'server.js bundle missing');

  const testPort = await getEphemeralPort();
  const baseUrl = `http://127.0.0.1:${testPort}`;
  const child = spawn('node', ['server.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(testPort),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stderrBuf = '';
  child.stderr.on('data', (chunk: Buffer) => {
    stderrBuf += chunk.toString('utf-8');
  });

  try {
    await waitForHealth(baseUrl);
    console.log(`• Ephemeral production server listening on ${baseUrl}`);

    // 1. HTML entry & cache policy
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200, 'GET / should return 200');
    assert.match(htmlRes.headers.get('cache-control') || '', /no-cache/i, 'index.html should use no-cache');
    const html = await htmlRes.text();
    assert.ok(html.includes('<div id="root"></div>'), 'index.html missing root mount');

    const assetMatch = html.match(/\/assets\/[^"']+\.js/);
    assert.ok(assetMatch, 'index.html missing hashed JS asset reference');
    const assetRes = await fetch(`${baseUrl}${assetMatch[0]}`);
    assert.equal(assetRes.status, 200, `Asset ${assetMatch[0]} failed`);
    assert.match(
      assetRes.headers.get('cache-control') || '',
      /immutable/i,
      'Hashed /assets/* must use immutable caching'
    );
    const mainJsCode = await assetRes.text();
    assert.ok(!mainJsCode.includes('jsxDEV'), 'Production bundle must not contain jsxDEV');
    assert.ok(mainJsCode.includes('/sw.js'), 'Production bundle must reference /sw.js registration');

    // 2. PWA Manifest, Service Worker & Icons
    const manifestRes = await fetch(`${baseUrl}/manifest.webmanifest`);
    assert.equal(manifestRes.status, 200, 'manifest.webmanifest missing');
    assert.match(manifestRes.headers.get('cache-control') || '', /no-cache/i);
    assert.match(
      manifestRes.headers.get('content-type') || '',
      /manifest\+json|application\/json/i,
      'manifest.webmanifest must return manifest JSON content-type'
    );
    const manifest = (await manifestRes.json()) as {
      id?: string;
      short_name?: string;
      start_url?: string;
      scope?: string;
      display?: string;
      icons?: Array<{ sizes?: string; purpose?: string; src?: string }>;
    };
    assert.equal(manifest.id, '/');
    assert.equal(manifest.start_url, '/');
    assert.equal(manifest.scope, '/');
    assert.equal(manifest.display, 'standalone');
    assert.ok((manifest.short_name || '').length <= 12, 'short_name must stay <= 12 chars');
    const has192 = manifest.icons?.some((i) => i.sizes === '192x192' && i.purpose === 'any');
    const has512 = manifest.icons?.some((i) => i.sizes === '512x512' && i.purpose === 'any');
    const hasMaskable = manifest.icons?.some((i) => i.sizes === '512x512' && i.purpose === 'maskable');
    assert.ok(has192 && has512 && hasMaskable, 'Manifest must define 192, 512, and maskable 512 icons');

    const swRes = await fetch(`${baseUrl}/sw.js`);
    assert.equal(swRes.status, 200, 'Expected 200 for /sw.js');
    assert.match(swRes.headers.get('cache-control') || '', /no-cache/i);
    assert.match(
      swRes.headers.get('content-type') || '',
      /javascript/i,
      '/sw.js must be served with a JavaScript content-type'
    );
    const swCode = await swRes.text();
    new vm.Script(swCode, { filename: 'sw.js' });
    assert.ok(swCode.includes('stratum-tracks-v1'), 'Compiled SW missing stratum-tracks-v1 cache');
    assert.ok(swCode.includes('stratum-map-tiles-v1'), 'Compiled SW missing stratum-map-tiles-v1 cache');
    assert.ok(swCode.includes('SKIP_WAITING'), 'Compiled SW missing SKIP_WAITING handler');
    assert.ok(swCode.includes('index.html'), 'Compiled SW missing precached index.html revision');
    const manifestMatch = swCode.match(/\[\s*\{[^;]*?revision[^;]*?\}\s*\]/);
    assert.ok(manifestMatch, 'Compiled SW missing injected precache manifest');
    const precacheEntries = JSON.parse(
      manifestMatch[0].replace(/([{,])(\w+):/g, '$1"$2":').replace(/`([^`]*)`/g, '"$1"')
    ) as Array<{ url: string }>;
    const uniqueUrls = new Set(precacheEntries.map((e) => e.url));
    assert.equal(
      uniqueUrls.size,
      precacheEntries.length,
      `Compiled SW contains duplicate precache URLs (${precacheEntries.length} total vs ${uniqueUrls.size} unique)`
    );
    for (const requiredUrl of [
      'index.html',
      'manifest.webmanifest',
      'apple-touch-icon.png',
      'pwa-192x192.png',
      'pwa-512x512.png',
      'pwa-maskable-512x512.png',
      'icon.svg',
    ]) {
      assert.ok(uniqueUrls.has(requiredUrl), `SW precache manifest missing ${requiredUrl}`);
    }

    for (const assetPath of [
      '/apple-touch-icon.png',
      '/pwa-192x192.png',
      '/pwa-512x512.png',
      '/pwa-maskable-512x512.png',
      '/icon.svg',
    ]) {
      const r = await fetch(`${baseUrl}${assetPath}`);
      assert.equal(r.status, 200, `Expected 200 for ${assetPath}`);
    }

    // 3. API Health, Rooms & 404 JSON Guard
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as { ok: boolean; mode: string; service: string };
    assert.equal(health.ok, true);
    assert.equal(health.mode, 'production');

    const roomsRes = await fetch(`${baseUrl}/api/multiplayer/rooms`);
    assert.equal(roomsRes.status, 200);
    const roomsBody = (await roomsRes.json()) as { rooms: unknown[] };
    assert.ok(Array.isArray(roomsBody.rooms));

    const notFoundRes = await fetch(`${baseUrl}/api/nonexistent-route`);
    assert.equal(notFoundRes.status, 404, 'Unknown /api/* route must return 404 JSON');
    assert.match(notFoundRes.headers.get('content-type') || '', /application\/json/);

    // 4. Multiplayer /ws Upgrade & Welcome Handshake
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('/ws welcome handshake timed out')), 4000);
      const ws = new WebSocket(`ws://127.0.0.1:${testPort}/ws`);
      ws.on('message', (buf) => {
        const msg = JSON.parse(buf.toString()) as { type?: string };
        if (msg.type === 'welcome') {
          clearTimeout(timer);
          ws.close();
          resolve();
        }
      });
      ws.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });

    console.log('• HTTP routes, cache headers, PWA assets, JSON 404 guard, and /ws handshake verified.');
    console.log('\nDEPLOYMENT CHECK PASSED: Production build and server ready.\n');
  } finally {
    child.kill('SIGTERM');
    await new Promise<void>((resolve) => {
      const killTimer = setTimeout(() => {
        child.kill('SIGKILL');
        resolve();
      }, 3000);
      child.once('exit', () => {
        clearTimeout(killTimer);
        resolve();
      });
    });
    if (stderrBuf.trim()) {
      console.error('Production server stderr:', stderrBuf.trim());
    }
  }
}

verifyProductionBundleAndServer().catch((err) => {
  console.error('\nDEPLOYMENT CHECK FAILED:', err);
  process.exit(1);
});
