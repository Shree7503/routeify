/**
 * Prim's Minimum Spanning Tree Algorithm
 * Time Complexity: O(E log V) with min-heap
 * 
 * Used as base for TSP approximation
 */

import { Graph } from './graph';
import { MinHeap } from './minHeap';
import { Edge } from '@/types';

export interface MSTResult {
  edges: Edge[];
  totalWeight: number;
  visitedOrder: number[];
}

/**
 * Compute MST using Prim's algorithm
 */
export function primMST(graph: Graph, startNode = 0): MSTResult {
  const n = graph.getNodeCount();
  const mstEdges: Edge[] = [];
  const visited = new Set<number>();
  const parent = new Map<number, number>();
  const minHeap = new MinHeap();
  const visitedOrder: number[] = [];
  
  let totalWeight = 0;

  // Start from the depot/start node
  visited.add(startNode);
  visitedOrder.push(startNode);
  
  // Add all edges from start node to heap
  for (const { node, weight } of graph.getNeighbors(startNode)) {
    minHeap.insert(node, weight);
    parent.set(node, startNode);
  }

  // Process until all nodes are visited or heap is empty
  while (!minHeap.isEmpty() && visited.size < n) {
    const minNode = minHeap.extractMin();
    if (!minNode) break;

    const { id: currentNode, priority: edgeWeight } = minNode;

    // Skip if already visited
    if (visited.has(currentNode)) continue;

    // Add to MST
    visited.add(currentNode);
    visitedOrder.push(currentNode);
    
    const parentNode = parent.get(currentNode);
    if (parentNode !== undefined) {
      mstEdges.push({
        from: parentNode,
        to: currentNode,
        weight: edgeWeight,
      });
      totalWeight += edgeWeight;
    }

    // Add all edges from current node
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
  }

  return {
    edges: mstEdges,
    totalWeight,
    visitedOrder,
  };
}

/**
 * Build adjacency list from MST edges for DFS traversal
 */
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
