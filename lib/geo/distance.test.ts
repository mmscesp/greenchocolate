import { describe, expect, it } from 'vitest';
import { estimateWalkingMinutes, formatDistance, haversineMeters, nearestByDistance } from './distance';
import { BARCELONA_LANDMARKS, getNearestBarcelonaLandmarks } from './barcelona-landmarks';

describe('haversineMeters', () => {
  it('is zero for identical points', () => {
    expect(haversineMeters({ lat: 41.4, lng: 2.17 }, { lat: 41.4, lng: 2.17 })).toBe(0);
  });

  it('measures Plaça de Catalunya -> Sagrada Família at roughly 2 km', () => {
    const meters = haversineMeters({ lat: 41.38706, lng: 2.17007 }, { lat: 41.40363, lng: 2.17436 });
    expect(meters).toBeGreaterThan(1800);
    expect(meters).toBeLessThan(2000);
  });
});

describe('estimateWalkingMinutes', () => {
  it('applies the route factor at 80 m/min and never returns 0', () => {
    expect(estimateWalkingMinutes(0)).toBe(1);
    expect(estimateWalkingMinutes(800)).toBe(13);
  });
});

describe('formatDistance', () => {
  it('formats metres and kilometres', () => {
    expect(formatDistance(347, 'en-GB')).toBe('350 m');
    expect(formatDistance(1234, 'en-GB')).toBe('1.2 km');
    expect(formatDistance(1234, 'es-ES')).toBe('1,2 km');
  });
});

describe('nearestByDistance', () => {
  it('sorts by distance and limits', () => {
    const origin = { lat: 41.38, lng: 2.17 };
    const result = nearestByDistance(
      origin,
      [
        { id: 'far', point: { lat: 41.42, lng: 2.17 } },
        { id: 'near', point: { lat: 41.381, lng: 2.17 } },
        { id: 'mid', point: { lat: 41.39, lng: 2.17 } },
      ],
      2
    );
    expect(result.map((item) => item.id)).toEqual(['near', 'mid']);
    expect(result[0].walkingMinutes).toBeGreaterThan(0);
  });
});

describe('Barcelona landmarks', () => {
  it('has the 12 required landmarks inside Barcelona', () => {
    expect(BARCELONA_LANDMARKS).toHaveLength(12);
    for (const landmark of BARCELONA_LANDMARKS) {
      expect(landmark.point.lat).toBeGreaterThan(41.32);
      expect(landmark.point.lat).toBeLessThan(41.47);
      expect(landmark.point.lng).toBeGreaterThan(2.05);
      expect(landmark.point.lng).toBeLessThan(2.23);
    }
  });

  it('returns the Sagrada Família first for a club on Carrer de Lepant 311', () => {
    const [nearest] = getNearestBarcelonaLandmarks({ lat: 41.4065, lng: 2.1737 }, 'es', 3);
    expect(nearest.id).toBe('sagrada-familia');
    expect(nearest.walkingMinutes).toBeLessThan(10);
  });
});
