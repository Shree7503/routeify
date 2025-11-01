import { Graph } from './graph';
import { primMSTVisual, buildMSTAdjacencyList } from './mstVisual';

export interface TSPResult {
  route: number[];
  totalDistance: number;
  mstEdges: Array<{ from: number; to: number }>;
}

type EventEmitter = (event: { type: string; payload: any }) => void;

export async function tspApproximationVisual(
  graph: Graph,
  startNode = 0,
  emitEvent?: EventEmitter
): Promise<TSPResult> {
  emitEvent?.({ type: 'LOG', payload: { message: 'Starting TSP Approximation (MST + DFS)' } });

  const mstResult = await primMSTVisual(graph, startNode, emitEvent);

  emitEvent?.({ type: 'LOG', payload: { message: 'Building route via DFS preorder traversal' } });

  const adj = buildMSTAdjacencyList(mstResult.edges, graph.getNodeCount());
  const route = await dfsPreorderVisual(adj, startNode, emitEvent);

  let totalDistance = calculateRouteDistance(route, graph);

  emitEvent?.({ type: 'LOG', payload: { message: `Initial route distance: ${totalDistance.toFixed(2)} km` } });
  emitEvent?.({ type: 'LOG', payload: { message: 'Applying 2-opt optimization' } });

  const improvedRoute = await twoOptImprovementVisual(route, graph, emitEvent);
  const improvedDistance = calculateRouteDistance(improvedRoute, graph);

  emitEvent?.({ type: 'COST_UPDATE', payload: { cost: improvedDistance } });
  emitEvent?.({ type: 'LOG', payload: { message: `Final optimized distance: ${improvedDistance.toFixed(2)} km` } });

  return {
    route: improvedRoute,
    totalDistance: improvedDistance,
    mstEdges: mstResult.edges.map(e => ({ from: e.from, to: e.to })),
  };
}

async function dfsPreorderVisual(
  adj: Map<number, number[]>,
  start: number,
  emitEvent?: EventEmitter
): Promise<number[]> {
  const visited = new Set<number>();
  const route: number[] = [];

  async function dfs(node: number): Promise<void> {
    visited.add(node);
    route.push(node);

    emitEvent?.({ type: 'NODE_VISITED', payload: { nodeId: node } });
    await new Promise(resolve => setTimeout(resolve, 150));

    for (const neighbor of adj.get(node) || []) {
      if (!visited.has(neighbor)) {
        await dfs(neighbor);
      }
    }
  }

  await dfs(start);
  return route;
}

export function calculateRouteDistance(route: number[], graph: Graph): number {
  let distance = 0;

  for (let i = 0; i < route.length - 1; i++) {
    const weight = graph.getEdgeWeight(route[i], route[i + 1]);
    if (weight !== null) {
      distance += weight;
    }
  }

  const returnWeight = graph.getEdgeWeight(route[route.length - 1], route[0]);
  if (returnWeight !== null) {
    distance += returnWeight;
  }

  return distance;
}

async function twoOptImprovementVisual(
  route: number[],
  graph: Graph,
  emitEvent?: EventEmitter
): Promise<number[]> {
  let improved = true;
  let bestRoute = [...route];
  let iterations = 0;

  while (improved && iterations < 50) {
    improved = false;
    iterations++;

    for (let i = 1; i < bestRoute.length - 1; i++) {
      for (let j = i + 1; j < bestRoute.length; j++) {
        const before =
          (graph.getEdgeWeight(bestRoute[i - 1], bestRoute[i]) || 0) +
          (graph.getEdgeWeight(bestRoute[j], bestRoute[(j + 1) % bestRoute.length]) || 0);

        const after =
          (graph.getEdgeWeight(bestRoute[i - 1], bestRoute[j]) || 0) +
          (graph.getEdgeWeight(bestRoute[i], bestRoute[(j + 1) % bestRoute.length]) || 0);

        if (after < before) {
          const newRoute = [
            ...bestRoute.slice(0, i),
            ...bestRoute.slice(i, j + 1).reverse(),
            ...bestRoute.slice(j + 1),
          ];
          bestRoute = newRoute;
          improved = true;

          emitEvent?.({
            type: 'LOG',
            payload: { message: `2-opt: swapped edges at positions ${i},${j} (improved by ${(before - after).toFixed(2)})` }
          });

          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
    }
  }

  emitEvent?.({ type: 'LOG', payload: { message: `2-opt completed (${iterations} iterations)` } });

  return bestRoute;
}
