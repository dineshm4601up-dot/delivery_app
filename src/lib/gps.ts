/** Resolves to null (never rejects) when geolocation is unsupported, denied, or times out - GPS must never block the delivery flow. */
export function getCurrentPosition(): Promise<GeolocationPosition | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition((position) => resolve(position), () => resolve(null), {
      enableHighAccuracy: true,
      timeout: 8000,
    });
  });
}
