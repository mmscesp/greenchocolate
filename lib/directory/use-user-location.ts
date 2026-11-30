'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { GeoCoordinate } from '@/lib/club-map';

export type LocateStatus = 'idle' | 'locating' | 'active' | 'denied' | 'unavailable';

export interface UserLocationState {
  status: LocateStatus;
  location: GeoCoordinate | null;
  /** False on the server, on first paint and in browsers without the Geolocation API. */
  supported: boolean;
  /** Asks for the position. Permission-gated: the browser prompt only appears after this call. */
  request: () => void;
  clear: () => void;
}

const noopSubscribe = () => () => undefined;

/** "Near me": one-shot browser geolocation, only on an explicit user action. */
export function useUserLocation(): UserLocationState {
  const [status, setStatus] = useState<LocateStatus>('idle');
  const [location, setLocation] = useState<GeoCoordinate | null>(null);
  const supported = useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator !== 'undefined' && 'geolocation' in navigator,
    () => false
  );
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const request = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setStatus('unavailable');
      return;
    }
    setStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!mounted.current) return;
        setLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        setStatus('active');
      },
      (error) => {
        if (!mounted.current) return;
        setStatus(error.code === 1 ? 'denied' : 'unavailable');
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 120000 }
    );
  }, []);

  const clear = useCallback(() => {
    setLocation(null);
    setStatus('idle');
  }, []);

  return { status, location, supported, request, clear };
}
