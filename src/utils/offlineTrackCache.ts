/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import type { TrackDef } from '../types/game';

const TRACKS_CACHE_NAME = 'stratum-tracks-v1';
const TRACKS_URL_PREFIX = '/offline-tracks/';
const TRACKS_MANIFEST_URL = '/offline-tracks/manifest.json';

interface CachedTrackManifest {
  updatedAt: number;
  count: number;
  tracks: Array<{
    id: string;
    name: string;
    source: TrackDef['source'];
    biome: TrackDef['biome'];
  }>;
}

function dedupeTracks(tracks: TrackDef[]): TrackDef[] {
  const map = new Map<string, TrackDef>();
  for (const track of tracks) {
    if (track && typeof track.id === 'string' && track.id.length > 0) {
      map.set(track.id, track);
    }
  }
  return Array.from(map.values());
}

/**
 * Persists built-in and custom track definitions into the dedicated
 * `stratum-tracks-v1` Cache Storage bucket and notifies any active SW controller.
 */
export async function syncTrackDefinitionsToCache(
  tracks: TrackDef[]
): Promise<number> {
  const cleanTracks = dedupeTracks(tracks);
  if (typeof window === 'undefined' || !('caches' in window)) {
    return cleanTracks.length;
  }

  try {
    const cache = await caches.open(TRACKS_CACHE_NAME);
    const keepUrls = new Set<string>([
      new URL(TRACKS_MANIFEST_URL, window.location.origin).href,
    ]);
    const headers = {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-cache',
    };

    for (const track of cleanTracks) {
      const url = new URL(
        `${TRACKS_URL_PREFIX}${encodeURIComponent(track.id)}.json`,
        window.location.origin
      ).href;
      keepUrls.add(url);
      await cache.put(
        url,
        new Response(JSON.stringify(track), { status: 200, headers })
      );
    }

    const manifest: CachedTrackManifest = {
      updatedAt: Date.now(),
      count: cleanTracks.length,
      tracks: cleanTracks.map((t) => ({
        id: t.id,
        name: t.name,
        source: t.source,
        biome: t.biome,
      })),
    };
    await cache.put(
      new URL(TRACKS_MANIFEST_URL, window.location.origin).href,
      new Response(JSON.stringify(manifest), { status: 200, headers })
    );

    const existing = await cache.keys();
    for (const req of existing) {
      if (!keepUrls.has(req.url)) {
        await cache.delete(req);
      }
    }
  } catch {
    // Cache Storage unavailable (e.g., restricted private mode)
  }

  try {
    navigator.serviceWorker?.controller?.postMessage({
      type: 'CACHE_TRACKS',
      tracks: cleanTracks,
    });
  } catch {
    // Ignore SW postMessage failure when no active controller exists
  }

  return cleanTracks.length;
}

/**
 * Hydrates saved custom / Google Maps track definitions from Cache Storage
 * if localStorage custom track data is missing or cleared offline.
 */
export async function loadCachedCustomTracks(): Promise<TrackDef[]> {
  if (typeof window === 'undefined' || !('caches' in window)) return [];
  try {
    const cache = await caches.open(TRACKS_CACHE_NAME);
    const manifestRes = await cache.match(
      new URL(TRACKS_MANIFEST_URL, window.location.origin).href
    );
    if (!manifestRes) return [];
    const manifest = (await manifestRes.json()) as CachedTrackManifest;
    if (!Array.isArray(manifest.tracks)) return [];

    const restored: TrackDef[] = [];
    for (const entry of manifest.tracks) {
      if (entry.source === 'builtin') continue;
      const trackRes = await cache.match(
        new URL(
          `${TRACKS_URL_PREFIX}${encodeURIComponent(entry.id)}.json`,
          window.location.origin
        ).href
      );
      if (!trackRes) continue;
      const parsed = (await trackRes.json()) as TrackDef;
      if (parsed && typeof parsed.id === 'string' && Array.isArray(parsed.gates)) {
        restored.push(parsed);
      }
    }
    return restored;
  } catch {
    return [];
  }
}

export async function getCachedTrackCount(): Promise<number> {
  if (typeof window === 'undefined' || !('caches' in window)) return 0;
  try {
    const cache = await caches.open(TRACKS_CACHE_NAME);
    const manifestRes = await cache.match(
      new URL(TRACKS_MANIFEST_URL, window.location.origin).href
    );
    if (!manifestRes) return 0;
    const manifest = (await manifestRes.json()) as CachedTrackManifest;
    return typeof manifest.count === 'number' ? manifest.count : 0;
  } catch {
    return 0;
  }
}
