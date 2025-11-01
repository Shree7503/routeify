/**
 * Dijkstra's Shortest Path Algorithm
 * Time Complexity: O(E log V) with min-heap
 * 
 * Used for finding shortest path to overflow bins
 */

import { Graph } from './graph';
import { MinHeap } from './minHeap';

export interface DijkstraResult {
  distances: Map<number, number>;
  previous: Map<number, number | null>;
  path: number[];
}

/**
 * Compute shortest paths from source node to all other nodes
 */
export function dijkstra(graph: Graph, source: number): DijkstraResult {
  const distances = new Map<number, number>();
  const previous = new Map<number, number | null>();
  const minHeap = new MinHeap();
  
  const n = graph.getNodeCount();
  
  // Initialize distances
  for (let i = 0; i < n; i++) {
    distances.set(i, Infinity);
    previous.set(i, null);
  }
  
  distances.set(source, 0);
  minHeap.insert(source, 0);
  
  while (!minHeap.isEmpty()) {
    const minNode = minHeap.extractMin();
    if (!minNode) break;
    
    const { id: current, priority: currentDist } = minNode;
    
    // Skip if we've found a better path already
    if (currentDist > (distances.get(current) || Infinity)) {
      continue;
    }
    
    // Check all neighbors
    for (const { node: neighbor, weight } of graph.getNeighbors(current)) {
      const newDist = currentDist + weight;
      
      if (newDist < (distances.get(neighbor) || Infinity)) {
        distances.set(neighbor, newDist);
        previous.set(neighbor, current);
        minHeap.insert(neighbor, newDist);
      }
    }
  }
  
  return {
    distances,
    previous,
    path: [],
  };
}

/**
 * Reconstruct shortest path from source to target
 */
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

/**
 * Find shortest path from source to target
 */
export function shortestPath(
  graph: Graph,
  source: number,
  target: number
): { path: number[]; distance: number } {
  const result = dijkstra(graph, source);
  const path = reconstructPath(result.previous, target);
  const distance = result.distances.get(target) || Infinity;
  
  return { path, distance };
}
