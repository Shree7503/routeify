import { Graph } from './graph';

export interface TwoOptResult {
  route: number[];
  totalDistance: number;
}

type EventEmitter = (event: { type: string; payload: any }) => void;

function calculateRouteDistance(route: number[], graph: Graph): number {
  let distance = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const weight = graph.getEdgeWeight(route[i], route[i + 1]);
    if (weight !== null) distance += weight;
  }
  const returnWeight = graph.getEdgeWeight(route[route.length - 1], route[0]);
  if (returnWeight !== null) distance += returnWeight;
  return distance;
}

export async function twoOptVisual(
  initialRoute: number[],
  graph: Graph,
  emitEvent?: EventEmitter
): Promise<TwoOptResult> {
  let route = [...initialRoute];
  let improved = true;
  let totalDistance = calculateRouteDistance(route, graph);
  emitEvent?.({ type: 'LOG', payload: { message: `Starting 2-opt improvement. Initial distance: ${totalDistance.toFixed(2)} km` } });
  while (improved) {
    improved = false;
    for (let i = 1; i < route.length - 1; i++) {
      for (let k = i + 1; k < route.length; k++) {
        const newRoute = route.slice(0, i).concat(route.slice(i, k + 1).reverse(), route.slice(k + 1));
        const newDistance = calculateRouteDistance(newRoute, graph);
        if (newDistance < totalDistance) {
          emitEvent?.({ type: 'LOG', payload: { message: `2-opt swap: improved distance from ${totalDistance.toFixed(2)} to ${newDistance.toFixed(2)} km` } });
          route = newRoute;
          totalDistance = newDistance;
          improved = true;
          await new Promise(resolve => setTimeout(resolve, 150));
        }
      }
    }
  }
  emitEvent?.({ type: 'COST_UPDATE', payload: { cost: totalDistance } });
  emitEvent?.({ type: 'LOG', payload: { message: `2-opt optimization complete. Final distance: ${totalDistance.toFixed(2)} km` } });
  return { route, totalDistance };
}
