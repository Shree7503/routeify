import { Graph } from './graph';
import { MinHeap } from './minHeap';
import { Edge } from '@/types';

export interface MSTResult {
  edges: Edge[];
  totalWeight: number;
  visitedOrder: number[];
}

type EventEmitter = (event: { type: string; payload: any }) => void;

export async function primMSTVisual(
  graph: Graph,
  startNode = 0,
  emitEvent?: EventEmitter
): Promise<MSTResult> {
  const n = graph.getNodeCount();
  const mstEdges: Edge[] = [];
  const visited = new Set<number>();
  const parent = new Map<number, number>();
  const minHeap = new MinHeap();
  const visitedOrder: number[] = [];

  let totalWeight = 0;

  emitEvent?.({ type: 'LOG', payload: { message: `Starting Prim's MST from node ${startNode}` } });

  visited.add(startNode);
  visitedOrder.push(startNode);

  emitEvent?.({ type: 'NODE_VISITED', payload: { nodeId: startNode, cost: 0 } });

  const heapSnapshot: Array<{ id: number; priority: number }> = [];
  for (const { node, weight } of graph.getNeighbors(startNode)) {
    minHeap.insert(node, weight);
    parent.set(node, startNode);
    heapSnapshot.push({ id: node, priority: weight });
  }

  emitEvent?.({ type: 'PQ_UPDATE', payload: { heap: heapSnapshot } });

  while (!minHeap.isEmpty() && visited.size < n) {
    const minNode = minHeap.extractMin();
    if (!minNode) break;

    const { id: currentNode, priority: edgeWeight } = minNode;

    if (visited.has(currentNode)) continue;

    visited.add(currentNode);
    visitedOrder.push(currentNode);

    emitEvent?.({ type: 'NODE_VISITED', payload: { nodeId: currentNode, cost: edgeWeight } });

    const parentNode = parent.get(currentNode);
    if (parentNode !== undefined) {
      mstEdges.push({
        from: parentNode,
        to: currentNode,
        weight: edgeWeight,
      });
      totalWeight += edgeWeight;

      emitEvent?.({
        type: 'MST_EDGE_ADD',
        payload: { from: parentNode, to: currentNode, weight: edgeWeight }
      });
      emitEvent?.({ type: 'MST_UPDATE', payload: { edges: mstEdges, totalCost: totalWeight } });

      await new Promise(resolve => setTimeout(resolve, 400));
    }

    const newHeapSnapshot: Array<{ id: number; priority: number }> = [];
    for (const { node, weight } of graph.getNeighbors(currentNode)) {
      if (!visited.has(node)) {
        if (minHeap.contains(node)) {
          minHeap.decreasePriority(node, weight);
        } else {
          minHeap.insert(node, weight);
        }
        parent.set(node, currentNode);
      }
    }

    const updatedHeap = getHeapSnapshot(minHeap);
    if (updatedHeap.length > 0) {
      emitEvent?.({ type: 'PQ_UPDATE', payload: { heap: updatedHeap } });
    }

    await new Promise(resolve => setTimeout(resolve, 200));
  }

  emitEvent?.({ type: 'LOG', payload: { message: `MST completed (total weight: ${totalWeight.toFixed(2)})` } });

  return {
    edges: mstEdges,
    totalWeight,
    visitedOrder,
  };
}

function getHeapSnapshot(minHeap: MinHeap): Array<{ id: number; priority: number }> {
  const heapSnapshot: Array<{ id: number; priority: number }> = [];

  try {
    const heapArray = (minHeap as any).heap || [];
    for (const node of heapArray) {
      if (node && typeof node.id !== 'undefined') {
        heapSnapshot.push({ id: node.id, priority: node.priority });
      }
    }
  } catch (error) {
    console.warn('Could not access heap internals');
  }

  return heapSnapshot.sort((a, b) => a.priority - b.priority);
}

export function buildMSTAdjacencyList(edges: Edge[], nodeCount: number): Map<number, number[]> {
  const adj = new Map<number, number[]>();

  for (let i = 0; i < nodeCount; i++) {
    adj.set(i, []);
  }

  for (const edge of edges) {
    adj.get(edge.from)!.push(edge.to);
    adj.get(edge.to)!.push(edge.from);
  }

  return adj;
}
