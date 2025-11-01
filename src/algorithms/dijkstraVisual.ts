import { Graph } from './graph';
import { MinHeap } from './minHeap';

export interface DijkstraResult {
  distances: Map<number, number>;
  previous: Map<number, number | null>;
  path: number[];
}

type EventEmitter = (event: { type: string; payload: any }) => void;

export async function dijkstraVisual(
  graph: Graph,
  source: number,
  emitEvent?: EventEmitter
): Promise<DijkstraResult> {
  const distances = new Map<number, number>();
  const previous = new Map<number, number | null>();
  const minHeap = new MinHeap();
  const visited = new Set<number>();

  const n = graph.getNodeCount();

  emitEvent?.({ type: 'LOG', payload: { message: `Starting Dijkstra from node ${source}` } });

  for (let i = 0; i < n; i++) {
    distances.set(i, Infinity);
    previous.set(i, null);
  }

  distances.set(source, 0);
  minHeap.insert(source, 0);

  emitEvent?.({ type: 'LOG', payload: { message: `Node ${source} added to PQ (cost: 0)` } });
  emitEvent?.({ type: 'PQ_UPDATE', payload: { heap: [{ id: source, priority: 0 }] } });

  while (!minHeap.isEmpty()) {
    const minNode = minHeap.extractMin();
    if (!minNode) break;

    const { id: current, priority: currentDist } = minNode;

    if (currentDist > (distances.get(current) || Infinity)) {
      continue;
    }

    visited.add(current);
    emitEvent?.({ type: 'NODE_VISITED', payload: { nodeId: current, cost: currentDist } });

    await new Promise(resolve => setTimeout(resolve, 300));

    const neighbors = graph.getNeighbors(current);
    for (const { node: neighbor, weight } of neighbors) {
      const newDist = currentDist + weight;
      const oldDist = distances.get(neighbor) || Infinity;

      if (newDist < oldDist) {
        distances.set(neighbor, newDist);
        previous.set(neighbor, current);
        minHeap.insert(neighbor, newDist);

        emitEvent?.({ type: 'EDGE_RELAXED', payload: { from: current, to: neighbor, cost: newDist } });

        const heapSnapshot = getHeapSnapshot(minHeap);
        emitEvent?.({ type: 'PQ_UPDATE', payload: { heap: heapSnapshot } });

        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }
  }

  let totalCost = 0;
  for (let i = 0; i < n; i++) {
    const dist = distances.get(i);
    if (dist !== undefined && dist !== Infinity) {
      totalCost += dist;
    }
  }

  emitEvent?.({ type: 'COST_UPDATE', payload: { cost: totalCost } });
  emitEvent?.({ type: 'LOG', payload: { message: 'Dijkstra algorithm completed' } });

  return {
    distances,
    previous,
    path: [],
  };
}

function getHeapSnapshot(minHeap: MinHeap): Array<{ id: number; priority: number }> {
  const heapSnapshot: Array<{ id: number; priority: number }> = [];

  try {
    const heapArray = (minHeap as any).heap || [];
    for (const node of heapArray) {
      if (node && typeof node.id !== 'undefined') {
        heapSnapshot.push({ id: node.id, priority: node.priority || node.value });
      }
    }
  } catch (error) {
    console.warn('Could not access heap internals for visualization');
  }

  return heapSnapshot.sort((a, b) => a.priority - b.priority);
}

export function reconstructPath(
  previous: Map<number, number | null>,
  target: number
): number[] {
  const path: number[] = [];
  let current: number | null = target;

  while (current !== null) {
    path.unshift(current);
    current = previous.get(current) || null;
  }

  return path;
}

export async function shortestPathVisual(
  graph: Graph,
  source: number,
  target: number,
  emitEvent?: EventEmitter
): Promise<{ path: number[]; distance: number }> {
  const result = await dijkstraVisual(graph, source, emitEvent);
  const path = reconstructPath(result.previous, target);
  const distance = result.distances.get(target) || Infinity;

  if (distance < Infinity) {
    emitEvent?.({
      type: 'LOG',
      payload: { message: `Path found: ${path.join(' → ')} (distance: ${distance.toFixed(2)})` }
    });
  } else {
    emitEvent?.({
      type: 'LOG',
      payload: { message: 'No path found to target node' }
    });
  }

  return { path, distance };
}
