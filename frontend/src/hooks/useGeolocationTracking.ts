import { useCallback, useEffect, useRef, useState } from 'react';

export interface GeolocationState {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  timestamp: number | null;
  isTracking: boolean;
  error: string | null;
}

const DISTANCE_THRESHOLD_METRES = 200;
const TIME_THRESHOLD_MS = 45_000;

function haversineMetres(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function useGeolocationTracking(
  isAuthenticated: boolean,
  onMeaningfulMove?: (coords: { latitude: number; longitude: number; accuracy: number }) => void
) {
  const [state, setState] = useState<GeolocationState>({
    latitude: null,
    longitude: null,
    accuracy: null,
    timestamp: null,
    isTracking: false,
    error: null,
  });

  const watchIdRef = useRef<number | null>(null);
  const lastRefreshRef = useRef<{ lat: number; lon: number; time: number } | null>(null);
  const onMoveRef = useRef(onMeaningfulMove);
  onMoveRef.current = onMeaningfulMove;

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setState((prev) => ({ ...prev, isTracking: false }));
  }, []);

  const startTracking = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setState((prev) => ({
        ...prev,
        isTracking: false,
        error: 'Geolocation is not supported by your browser.',
      }));
      return;
    }

    if (watchIdRef.current !== null) {
      return;
    }

    setState((prev) => ({ ...prev, isTracking: true, error: null }));

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const timestamp = position.timestamp;

        setState({
          latitude,
          longitude,
          accuracy,
          timestamp,
          isTracking: true,
          error: accuracy > 5000 ? 'Location accuracy is low (>5 km).' : null,
        });

        const now = Date.now();
        const prev = lastRefreshRef.current;
        if (!prev) {
          lastRefreshRef.current = { lat: latitude, lon: longitude, time: now };
        } else {
          const dist = haversineMetres(prev.lat, prev.lon, latitude, longitude);
          if (dist >= DISTANCE_THRESHOLD_METRES && now - prev.time >= TIME_THRESHOLD_MS) {
            lastRefreshRef.current = { lat: latitude, lon: longitude, time: now };
            onMoveRef.current?.({ latitude, longitude, accuracy });
          }
        }
      },
      (err) => {
        let message = 'Unable to retrieve your location.';
        if (err.code === err.PERMISSION_DENIED) {
          message = 'Location permission denied. Please allow location access in your browser.';
          stopTracking();
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          message = 'Location information is unavailable.';
        } else if (err.code === err.TIMEOUT) {
          message = 'Location request timed out.';
        }
        setState((prev) => ({ ...prev, error: message }));
      },
      {
        enableHighAccuracy: true,
        maximumAge: 15_000,
        timeout: 15_000,
      }
    );
  }, [stopTracking]);

  useEffect(() => {
    if (!isAuthenticated) {
      stopTracking();
    }
  }, [isAuthenticated, stopTracking]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, []);

  return {
    ...state,
    startTracking,
    stopTracking,
  };
}
