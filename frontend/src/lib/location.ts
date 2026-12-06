/**
 * Light-weight browser GPS utility for capturing high-precision coordinates
 * when granted permission, with graceful fallback.
 */

export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export async function getBrowserLocation(): Promise<Coordinates | null> {
  if (!navigator.geolocation) {
    return null;
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (_err) => {
        // Permission denied or timeout
        resolve(null);
      },
      { timeout: 8000, enableHighAccuracy: true, maximumAge: 60000 }
    );
  });
}
