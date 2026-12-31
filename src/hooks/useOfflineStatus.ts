import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface OfflineStatus {
  isOnline: boolean;
  isStandaloneFile: boolean;
  isInstalledPwa: boolean;
  swReady: boolean;
  cachedAssetCount: number;
  canInstallPwa: boolean;
  triggerInstallPwa: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  refreshOfflineCache: () => Promise<number>;
}

export function useOfflineStatus(): OfflineStatus {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [swReady, setSwReady] = useState<boolean>(false);
  const [cachedAssetCount, setCachedAssetCount] = useState<number>(0);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const isStandaloneFile =
    typeof window !== 'undefined' && window.location.protocol === 'file:';
  const isInstalledPwa =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true);

  const inspectCaches = useCallback(async () => {
    if (typeof caches === 'undefined') return 0;
    try {
      const names = await caches.keys();
      let count = 0;
      for (const name of names) {
        if (!name.startsWith('fitpulse-')) continue;
        const c = await caches.open(name);
        const keys = await c.keys();
        count += keys.length;
      }
      setCachedAssetCount(count);
      return count;
    } catch {
      return 0;
    }
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const onInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onInstallPrompt);

    if ('serviceWorker' in navigator && !isStandaloneFile) {
      navigator.serviceWorker.ready
        .then((reg) => {
          if (reg.active) {
            setSwReady(true);
            inspectCaches();
          }
        })
        .catch(() => {});

      const onControllerChange = () => {
        setSwReady(true);
        inspectCaches();
      };
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

      return () => {
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
        window.removeEventListener('beforeinstallprompt', onInstallPrompt);
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      };
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
    };
  }, [inspectCaches, isStandaloneFile]);

  const triggerInstallPwa = useCallback(async () => {
    if (!deferredPrompt) return 'unavailable' as const;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    return outcome;
  }, [deferredPrompt]);

  const refreshOfflineCache = useCallback(async () => {
    if ('serviceWorker' in navigator && !isStandaloneFile) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
          if (reg.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
          if (reg.active) setSwReady(true);
        }
      } catch {
        // 离线时 update 失败是预期行为，保留现有缓存
      }
    }
    return inspectCaches();
  }, [inspectCaches, isStandaloneFile]);

  return {
    isOnline,
    isStandaloneFile,
    isInstalledPwa,
    swReady: isStandaloneFile ? true : swReady,
    cachedAssetCount,
    canInstallPwa: !!deferredPrompt,
    triggerInstallPwa,
    refreshOfflineCache,
  };
}
