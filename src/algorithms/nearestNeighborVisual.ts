import { Graph } from './graph';

export interface NNResult {
  route: number[];
  totalDistance: number;
}

type EventEmitter = (event: { type: string; payload: any }) => void;

export async function nearestNeighborVisual(
  graph: Graph,
  startNode = 0,
  emitEvent?: EventEmitter
): Promise<NNResult> {
  const n = graph.getNodeCount();
  const visited = new Set<number>();
  const route: number[] = [startNode];
  let totalDistance = 0;

  visited.add(startNode);
  emitEvent?.({ type: 'NODE_VISITED', payload: { nodeId: startNode, cost: 0 } });

  let current = startNode;
  for (let step = 1; step < n; step++) {
    let minDist = Infinity;
    let nextNode = -1;
    for (let neighbor = 0; neighbor < n; neighbor++) {
      if (!visited.has(neighbor)) {
        const dist = graph.getEdgeWeight(current, neighbor);
        if (dist !== null && dist < minDist) {
          minDist = dist;
          nextNode = neighbor;
        }
      }
    }
    if (nextNode === -1) break;
    route.push(nextNode);
    visited.add(nextNode);
    totalDistance += minDist;
    emitEvent?.({ type: 'EDGE_RELAXED', payload: { from: current, to: nextNode, cost: minDist } });
    emitEvent?.({ type: 'NODE_VISITED', payload: { nodeId: nextNode, cost: minDist } });
    await new Promise(resolve => setTimeout(resolve, 200));
    current = nextNode;
  }
  // Return to start
  const returnDist = graph.getEdgeWeight(current, startNode);
  if (returnDist !== null) {
    totalDistance += returnDist;
    emitEvent?.({ type: 'EDGE_RELAXED', payload: { from: current, to: startNode, cost: returnDist } });
  }
  emitEvent?.({ type: 'COST_UPDATE', payload: { cost: totalDistance } });
  emitEvent?.({ type: 'LOG', payload: { message: `Nearest Neighbor route complete. Total distance: ${totalDistance.toFixed(2)} km` } });
  return { route, totalDistance };
}
