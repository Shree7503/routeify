export interface GarbageBin {
  id: number;
  lat: number;
  lng: number;
  fillLevel: number; // 0-100
  capacity: number;
  lastCollection: Date;
}

export interface Depot {
  id: number;
  lat: number;
  lng: number;
  name: string;
}

export interface Truck {
  id: number;
  currentLat: number;
  currentLng: number;
  route: number[]; // Array of bin IDs
  capacity: number;
  currentLoad: number;
  color: string;
}

export interface Edge {
  from: number;
  to: number;
  weight: number;
}

export interface RouteMetrics {
  totalDistance: number;
  numberOfStops: number;
  overflowsHandled: number;
  distanceSaved: number;
  algorithmsUsed: string[];
}

export type AlgorithmType = 'MST' | 'TSP_APPROX' | 'NEAREST_NEIGHBOR' | 'TWO_OPT' | 'DIJKSTRA';

export interface SimulationState {
  isRunning: boolean;
  speed: number; // 1-10
  currentStep: number;
  totalSteps: number;
}
