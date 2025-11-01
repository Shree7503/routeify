/**
 * TSP Approximation Algorithm
 * 1. Compute MST using Prim's algorithm
 * 2. Perform preorder DFS traversal
 * 3. Apply 2-opt improvement heuristic
 * 
 * Time Complexity: O(n²) for 2-opt
 * Approximation Ratio: 2x optimal (MST-based)
 */

import { Graph } from './graph';
import { primMST, buildMSTAdjacencyList } from './mst';

export interface TSPResult {
  route: number[];
  totalDistance: number;
  mstEdges: Array<{ from: number; to: number }>;
}

/**
 * Main TSP approximation algorithm
 */
export function tspApproximation(graph: Graph, startNode = 0): TSPResult {
  // Step 1: Compute MST
  const mstResult = primMST(graph, startNode);
  
  // Step 2: DFS preorder traversal of MST
  const adj = buildMSTAdjacencyList(mstResult.edges, graph.getNodeCount());
  const route = dfsPreorder(adj, startNode);
  
  // Step 3: Calculate initial distance
  let totalDistance = calculateRouteDistance(route, graph);
  
  // Step 4: Apply 2-opt improvement
  const improvedRoute = twoOptImprovement(route, graph);
  const improvedDistance = calculateRouteDistance(improvedRoute, graph);

  return {
    route: improvedRoute,
    totalDistance: improvedDistance,
    mstEdges: mstResult.edges.map(e => ({ from: e.from, to: e.to })),
  };
}

/**
 * DFS preorder traversal of MST
 */
function dfsPreorder(adj: Map<number, number[]>, start: number): number[] {
  const visited = new Set<number>();
  const route: number[] = [];

  function dfs(node: number): void {
    visited.add(node);
    route.push(node);

    for (const neighbor of adj.get(node) || []) {
      if (!visited.has(neighbor)) {
        dfs(neighbor);
      }
    }
  }

  dfs(start);
  return route;
}

/**
 * Calculate total distance of a route
 */
export function calculateRouteDistance(route: number[], graph: Graph): number {
  let distance = 0;
  
  for (let i = 0; i < route.length - 1; i++) {
    const weight = graph.getEdgeWeight(route[i], route[i + 1]);
    if (weight !== null) {
      distance += weight;
    }
  }
  
  // Add return to start
  const returnWeight = graph.getEdgeWeight(route[route.length - 1], route[0]);
  if (returnWeight !== null) {
    distance += returnWeight;
  }
  
  return distance;
}

/**
 * 2-opt improvement heuristic
 * Iteratively swap edges to reduce total distance
 */
function twoOptImprovement(route: number[], graph: Graph): number[] {
  let improved = true;
  let bestRoute = [...route];
  
  while (improved) {
    improved = false;
    
    for (let i = 1; i < bestRoute.length - 1; i++) {
      for (let j = i + 1; j < bestRoute.length; j++) {
        // Calculate current distance
        const before = 
          (graph.getEdgeWeight(bestRoute[i - 1], bestRoute[i]) || 0) +
          (graph.getEdgeWeight(bestRoute[j], bestRoute[(j + 1) % bestRoute.length]) || 0);
        
        // Calculate distance after swap
        const after = 
          (graph.getEdgeWeight(bestRoute[i - 1], bestRoute[j]) || 0) +
          (graph.getEdgeWeight(bestRoute[i], bestRoute[(j + 1) % bestRoute.length]) || 0);
        
        if (after < before) {
          // Reverse the segment between i and j
          const newRoute = [
            ...bestRoute.slice(0, i),
            ...bestRoute.slice(i, j + 1).reverse(),
            ...bestRoute.slice(j + 1),
          ];
          bestRoute = newRoute;
          improved = true;
        }
      }
    }
  }
  
  return bestRoute;
}

/**
 * Nearest Neighbor heuristic (alternative TSP algorithm)
 */
export function nearestNeighbor(graph: Graph, startNode = 0): TSPResult {
  const n = graph.getNodeCount();
  const visited = new Set<number>();
  const route: number[] = [startNode];
  visited.add(startNode);
  
  let current = startNode;
  let totalDistance = 0;
  
  while (visited.size < n) {
    let nearest = -1;
    let minDist = Infinity;
    
    for (const { node, weight } of graph.getNeighbors(current)) {
      if (!visited.has(node) && weight < minDist) {
        minDist = weight;
        nearest = node;
      }
    }
    
    if (nearest === -1) break;
    
    route.push(nearest);
    visited.add(nearest);
    totalDistance += minDist;
    current = nearest;
  }
  
  // Return to start
  const returnDist = graph.getEdgeWeight(current, startNode);
  if (returnDist !== null) {
    totalDistance += returnDist;
  }
  
  return {
    route,
    totalDistance,
    mstEdges: [],
  };
}
