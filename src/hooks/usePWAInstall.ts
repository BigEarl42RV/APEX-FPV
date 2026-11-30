/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import type { TrackDef } from '../types/game';
import {
  getCachedTrackCount,
  syncTrackDefinitionsToCache,
} from '../utils/offlineTrackCache';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const checkStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    setIsInstalled(checkStandalone());

    const ua = window.navigator.userAgent.toLowerCase();
    const isTouchMac =
      /macintosh/.test(ua) &&
      typeof navigator.maxTouchPoints === 'number' &&
      navigator.maxTouchPoints > 1;
    setIsIOS(/iphone|ipad|ipod/.test(ua) || isTouchMac);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const mql = window.matchMedia('(display-mode: standalone)');
    const onDisplayChange = () => setIsInstalled(checkStandalone());

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mql.addEventListener?.('change', onDisplayChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mql.removeEventListener?.('change', onDisplayChange);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}

export function useOfflineSW(tracksToCache: TrackDef[]) {
  const [offlineReady, setOfflineReady] = useState(false);
  const [needRefresh, setNeedRefresh] = useState(false);
  const [cachedTrackCount, setCachedTrackCount] = useState(tracksToCache.length);
  const updateFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(
    null
  );
  const tracksRef = useRef(tracksToCache);
  tracksRef.current = tracksToCache;

  useEffect(() => {
    let active = true;
    let refreshTimer: number | undefined;

    void getCachedTrackCount().then((count) => {
      if (active && count > 0) setCachedTrackCount(count);
    });

    const updateSW = registerSW({
      immediate: true,
      onOfflineReady() {
        void syncTrackDefinitionsToCache(tracksRef.current).then((count) => {
          if (!active) return;
          setCachedTrackCount(count);
          setOfflineReady(true);
        });
      },
      onNeedRefresh() {
        if (!active) return;
        setNeedRefresh(true);
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration || !active) return;
        refreshTimer = window.setInterval(() => {
          void registration.update();
        }, 30 * 60 * 1000);
      },
      onRegisterError(error) {
        console.warn('[Stratum FPV] Service worker registration skipped:', error);
      },
    });
    updateFnRef.current = updateSW;

    return () => {
      active = false;
      if (refreshTimer !== undefined) {
        window.clearInterval(refreshTimer);
      }
    };
  }, []);

  useEffect(() => {
    if (!offlineReady) return;
    const timer = window.setTimeout(() => setOfflineReady(false), 4500);
    return () => window.clearTimeout(timer);
  }, [offlineReady]);

  useEffect(() => {
    let cancelled = false;
    void syncTrackDefinitionsToCache(tracksToCache).then((count) => {
      if (!cancelled) setCachedTrackCount(count);
    });
    return () => {
      cancelled = true;
    };
  }, [tracksToCache]);

  const applyUpdate = useCallback(() => {
    setNeedRefresh(false);
    void updateFnRef.current?.(true);
  }, []);

  const dismissOfflineReady = useCallback(() => {
    setOfflineReady(false);
  }, []);

  const dismissUpdate = useCallback(() => {
    setNeedRefresh(false);
  }, []);

  return {
    offlineReady,
    needRefresh,
    cachedTrackCount,
    applyUpdate,
    dismissOfflineReady,
    dismissUpdate,
  };
}

