import { GarbageBin, Depot } from '@/types';

/**
 * Generate random garbage bins within a city area
 */
export function generateRandomBins(
  count: number,
  centerLat: number,
  centerLng: number,
  radius: number
): GarbageBin[] {
  const bins: GarbageBin[] = [];
  
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    
    bins.push({
      id: i,
      lat: centerLat + (r * Math.cos(angle)) / 111,
      lng: centerLng + (r * Math.sin(angle)) / (111 * Math.cos(centerLat * Math.PI / 180)),
      fillLevel: Math.random() * 60, // Start between 0-60%
      capacity: 100,
      lastCollection: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
    });
  }
  
  return bins;
}

/**
 * Create depot at center
 */
export function createDepot(lat: number, lng: number): Depot {
  return {
    id: -1,
    lat,
    lng,
    name: 'Central Depot',
  };
}

/**
 * Format distance for display
 */
export function formatDistance(distance: number): string {
  return `${distance.toFixed(2)} km`;
}

/**
 * Format time for display
 */
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Get truck colors for visualization
 */
export function getTruckColor(index: number): string {///aersdtfgyukldtfijkdfghjkl
  const colors = [
    '#3b82f6', // blue
    '#10b981', // green
    '#f59e0b', // amber
    '#ef4444', // red
    '#8b5cf6', // purple
    '#ec4899', // pink
  ];
  return colors[index % colors.length];///xwdjvbwhjdvbfwkjdbfvkjwd
}
