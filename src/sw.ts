/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import { clientsClaim } from 'workbox-core';
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  getCacheKeyForURL,
  precacheAndRoute,
  type PrecacheEntry,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import {
  CacheFirst,
  NetworkOnly,
  StaleWhileRevalidate,
} from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import type { TrackDef } from './types/game';

interface SwExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}

interface SwMessageEvent extends Event {
  data?: {
    type?: string;
    tracks?: TrackDef[];
  };
  ports: ReadonlyArray<MessagePort>;
}

interface SwGlobalScope {
  __WB_MANIFEST: Array<PrecacheEntry | string>;
  location: Location;
  clients: {
    claim(): Promise<void>;
  };
  skipWaiting(): Promise<void>;
  addEventListener(type: 'activate', listener: (event: SwExtendableEvent) => void): void;
  addEventListener(type: 'message', listener: (event: SwMessageEvent) => void): void;
}

const sw = self as unknown as SwGlobalScope;

export const TRACKS_CACHE_NAME = 'stratum-tracks-v1';
export const TRACKS_URL_PREFIX = '/offline-tracks/';
export const TRACKS_MANIFEST_URL = '/offline-tracks/manifest.json';

const manifestEntries = (self as unknown as SwGlobalScope).__WB_MANIFEST || [];
precacheAndRoute(manifestEntries);
cleanupOutdatedCaches();

sw.addEventListener('activate', (event) => {
  event.waitUntil(sw.clients.claim());
});

// Never intercept API endpoints or multiplayer WebSocket upgrades
registerRoute(
  ({ url }) =>
    url.origin === sw.location.origin &&
    (url.pathname.startsWith('/api/') || url.pathname === '/ws'),
  new NetworkOnly()
);

// App-shell SPA navigation fallback when precached (production bundle)
if (manifestEntries.length > 0 && getCacheKeyForURL('/index.html')) {
  registerRoute(
    new NavigationRoute(createHandlerBoundToURL('/index.html'), {
      denylist: [/^\/api\//, /^\/ws(?:$|\?)/, /^\/offline-tracks\//],
    })
  );
}

// Track definitions stored as virtual JSON entries in stratum-tracks-v1
registerRoute(
  ({ url }) =>
    url.origin === sw.location.origin &&
    url.pathname.startsWith(TRACKS_URL_PREFIX),
  new CacheFirst({
    cacheName: TRACKS_CACHE_NAME,
    plugins: [
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);

// Same-origin static media, icons, and fonts
registerRoute(
  ({ request, url }) =>
    url.origin === sw.location.origin &&
    (request.destination === 'image' ||
      request.destination === 'font' ||
      request.destination === 'audio'),
  new CacheFirst({
    cacheName: 'stratum-game-assets-v1',
    plugins: [
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
      new ExpirationPlugin({
        maxEntries: 80,
        maxAgeSeconds: 60 * 60 * 24 * 30,
      }),
    ],
  })
);

// Google Fonts CSS & WOFF2 font files
registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com',
  new CacheFirst({
    cacheName: 'google-fonts-cache',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 20,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
    ],
  })
);

registerRoute(
  ({ url }) => url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'gstatic-fonts-cache',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 20,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
    ],
  })
);

// Google Maps raster/vector tiles & static map assets for offline circuit context
registerRoute(
  ({ url }) =>
    url.hostname === 'maps.gstatic.com' ||
    url.hostname === 'tile.googleapis.com' ||
    /^khms\d*\.googleapis\.com$/i.test(url.hostname) ||
    (url.hostname === 'maps.googleapis.com' &&
      (url.pathname.startsWith('/maps/vt') ||
        url.pathname.startsWith('/maps/api/staticmap') ||
        url.pathname.startsWith('/maps-api-v3'))),
  new StaleWhileRevalidate({
    cacheName: 'stratum-map-tiles-v1',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 160,
        maxAgeSeconds: 60 * 60 * 24 * 14,
      }),
    ],
  })
);

async function persistTracksIntoCache(tracks: TrackDef[]): Promise<number> {
  const cache = await caches.open(TRACKS_CACHE_NAME);
  const deduped = new Map<string, TrackDef>();
  for (const track of tracks) {
    if (track && typeof track.id === 'string' && track.id.length > 0) {
      deduped.set(track.id, track);
    }
  }

  const keepUrls = new Set<string>([
    new URL(TRACKS_MANIFEST_URL, sw.location.origin).href,
  ]);

  const jsonHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache',
  };

  for (const track of deduped.values()) {
    const url = new URL(
      `${TRACKS_URL_PREFIX}${encodeURIComponent(track.id)}.json`,
      sw.location.origin
    ).href;
    keepUrls.add(url);
    await cache.put(
      url,
      new Response(JSON.stringify(track), { status: 200, headers: jsonHeaders })
    );
  }

  const manifestPayload = {
    updatedAt: Date.now(),
    count: deduped.size,
    tracks: Array.from(deduped.values()).map((t) => ({
      id: t.id,
      name: t.name,
      source: t.source,
      biome: t.biome,
    })),
  };

  await cache.put(
    new URL(TRACKS_MANIFEST_URL, sw.location.origin).href,
    new Response(JSON.stringify(manifestPayload), {
      status: 200,
      headers: jsonHeaders,
    })
  );

  const existingKeys = await cache.keys();
  for (const req of existingKeys) {
    if (!keepUrls.has(req.url)) {
      await cache.delete(req);
    }
  }

  return deduped.size;
}

sw.addEventListener('message', (event) => {
  const msgType = event.data?.type;
  if (msgType === 'SKIP_WAITING') {
    void sw.skipWaiting();
    return;
  }

  if (msgType === 'CACHE_TRACKS' && Array.isArray(event.data?.tracks)) {
    const tracks = event.data.tracks;
    const work = persistTracksIntoCache(tracks).then((count) => {
      event.ports[0]?.postMessage({ ok: true, count });
    });
    if ('waitUntil' in event && typeof (event as unknown as SwExtendableEvent).waitUntil === 'function') {
      (event as unknown as SwExtendableEvent).waitUntil(work);
    }
  }
});
