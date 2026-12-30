type Point = { lat: number; lon: number };

const METERS_PER_DEGREE = 111_320;

/** Flat approximation, accurate enough within a city. */
export function distanceInMeters(from: Point, to: Point) {
  const y = (to.lat - from.lat) * METERS_PER_DEGREE;
  const x = (to.lon - from.lon) * METERS_PER_DEGREE * Math.cos((from.lat * Math.PI) / 180);
  return Math.hypot(x, y);
}
