import { GarbageBin, Depot } from '@/types';

// Sample data for San Francisco area
export const CITY_CENTER = {
  lat: 37.7749,
  lng: -122.4194,
};

export const sampleBins: GarbageBin[] = [
  { id: 0, lat: 37.7849, lng: -122.4094, fillLevel: 35, capacity: 100, lastCollection: new Date() },
  { id: 1, lat: 37.7649, lng: -122.4294, fillLevel: 58, capacity: 100, lastCollection: new Date() },
  { id: 2, lat: 37.7749, lng: -122.4394, fillLevel: 42, capacity: 100, lastCollection: new Date() },
  { id: 3, lat: 37.7949, lng: -122.4194, fillLevel: 71, capacity: 100, lastCollection: new Date() },
  { id: 4, lat: 37.7549, lng: -122.4094, fillLevel: 28, capacity: 100, lastCollection: new Date() },
  { id: 5, lat: 37.7849, lng: -122.4294, fillLevel: 65, capacity: 100, lastCollection: new Date() },
  { id: 6, lat: 37.7649, lng: -122.4094, fillLevel: 49, capacity: 100, lastCollection: new Date() },
  { id: 7, lat: 37.7749, lng: -122.4494, fillLevel: 83, capacity: 100, lastCollection: new Date() },
  { id: 8, lat: 37.7949, lng: -122.4394, fillLevel: 37, capacity: 100, lastCollection: new Date() },
  { id: 9, lat: 37.7549, lng: -122.4294, fillLevel: 52, capacity: 100, lastCollection: new Date() },
  { id: 10, lat: 37.7849, lng: -122.4494, fillLevel: 44, capacity: 100, lastCollection: new Date() },
  { id: 11, lat: 37.7649, lng: -122.4394, fillLevel: 61, capacity: 100, lastCollection: new Date() },
  { id: 12, lat: 37.7749, lng: -122.4594, fillLevel: 33, capacity: 100, lastCollection: new Date() },
  { id: 13, lat: 37.7949, lng: -122.4094, fillLevel: 76, capacity: 100, lastCollection: new Date() },
  { id: 14, lat: 37.7549, lng: -122.4494, fillLevel: 29, capacity: 100, lastCollection: new Date() },
];

export const sampleDepot: Depot = {
  id: -1,
  lat: CITY_CENTER.lat,
  lng: CITY_CENTER.lng,
  name: 'Central Depot',
};
