/**
 * Calculate Euclidean distance between two points
 * Used for creating weighted edges in the graph
 */
export function euclideanDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dlat = lat2 - lat1;
  const dlng = lng2 - lng1;
  return Math.sqrt(dlat * dlat + dlng * dlng) * 111; // Approximate km
}

/**
 * Calculate Haversine distance (more accurate for geographic coordinates)
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Get color based on fill level
 */
export function getFillColor(fillLevel: number): string {
  if (fillLevel < 40) return '#22c55e'; // green
  if (fillLevel < 60) return '#eab308'; // yellow
  if (fillLevel < 80) return '#f97316'; // orange
  return '#dc2626'; // red - overflow
}
