/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import http from 'http';
import path from 'path';
import express from 'express';
import { MultiplayerServerManager } from './src/server/multiplayerServer';

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

async function bootstrap() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const httpServer = http.createServer(app);
  const mpServer = new MultiplayerServerManager(httpServer);

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      service: 'stratum-fpv-multiplayer',
      mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
      uptimeSec: Math.round(process.uptime()),
      activeRooms: mpServer.getPublicRooms().length,
    });
  });

  app.get('/api/multiplayer/rooms', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ rooms: mpServer.getPublicRooms() });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const assetsPrefix = `${path.join(distDir, 'assets')}${path.sep}`;
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (filePath.startsWith(assetsPrefix)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (
            base === 'index.html' ||
            base === 'sw.js' ||
            base === 'registerSW.js' ||
            base === 'manifest.webmanifest'
          ) {
            res.setHeader('Cache-Control', 'no-cache');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      if (req.path === '/ws') {
        res.status(426).json({ ok: false, error: 'WebSocket upgrade required' });
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, HOST, () => {
    console.log(`[Stratum FPV] Server listening on http://${HOST}:${PORT}`);
  });

  const shutdown = () => {
    mpServer.dispose();
    httpServer.close(() => process.exit(0));
    httpServer.closeAllConnections?.();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

void bootstrap();
