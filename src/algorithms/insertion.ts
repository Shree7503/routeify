/**
 * Greedy Insertion Algorithm for Dynamic Rerouting
 * Used when a bin overflows and needs to be added to existing route
 * Time Complexity: O(n) where n = route length
 */

import { Graph } from './graph';

export interface InsertionResult {
  newRoute: number[];
  insertPosition: number;
  addedDistance: number;
}

/**
 * Find cheapest insertion point for a new bin in existing route
 * Uses greedy heuristic: minimize Δ = dist(i, new) + dist(new, j) - dist(i, j)
 */
export function cheapestInsertion(
  currentRoute: number[],
  newBinId: number,
  graph: Graph
): InsertionResult {
  if (currentRoute.length === 0) {
    return {
      newRoute: [newBinId],
      insertPosition: 0,
      addedDistance: 0,
    };
  }

  if (currentRoute.length === 1) {
    const dist = graph.getEdgeWeight(currentRoute[0], newBinId) || 0;
    return {
      newRoute: [currentRoute[0], newBinId],
      insertPosition: 1,
      addedDistance: dist * 2, // Go and return
    };
  }

  let minDelta = Infinity;
  let bestPosition = 1;
  let minAddedDistance = Infinity;

  // Try inserting between each pair of consecutive nodes
  for (let i = 0; i < currentRoute.length; i++) {
    const current = currentRoute[i];
    const next = currentRoute[(i + 1) % currentRoute.length];

    // Calculate current edge distance
    const currentEdgeDist = graph.getEdgeWeight(current, next) || 0;

    // Calculate new distances
    const distToNew = graph.getEdgeWeight(current, newBinId) || 0;
    const distFromNew = graph.getEdgeWeight(newBinId, next) || 0;

    // Calculate delta (increase in total distance)
    const delta = distToNew + distFromNew - currentEdgeDist;

    if (delta < minDelta) {
      minDelta = delta;
      bestPosition = i + 1;
      minAddedDistance = distToNew + distFromNew - currentEdgeDist;
    }
  }

  // Insert at best position
  const newRoute = [
    ...currentRoute.slice(0, bestPosition),
    newBinId,
    ...currentRoute.slice(bestPosition),
  ];

  return {
    newRoute,
    insertPosition: bestPosition,
    addedDistance: minAddedDistance,
  };
}

/**
 * Find nearest point on route to a new bin
 */
export function findNearestRoutePoint(
  route: number[],
  newBinId: number,
  graph: Graph
): { nodeId: number; distance: number; index: number } {
  let minDist = Infinity;
  let nearestNode = route[0];
  let nearestIndex = 0;

  for (let i = 0; i < route.length; i++) {
    const dist = graph.getEdgeWeight(route[i], newBinId);
    if (dist !== null && dist < minDist) {
      minDist = dist;
      nearestNode = route[i];
      nearestIndex = i;
    }
  }

  return {
    nodeId: nearestNode,
    distance: minDist,
    index: nearestIndex,
  };
}

/**
 * Reoptimize route after insertion using simple local search
 */
export function reoptimizeRoute(route: number[], graph: Graph): number[] {
  let improved = true;
  let currentRoute = [...route];

  while (improved) {
    improved = false;

    // Try swapping adjacent nodes
    for (let i = 1; i < currentRoute.length - 1; i++) {
      const before =
        (graph.getEdgeWeight(currentRoute[i - 1], currentRoute[i]) || 0) +
        (graph.getEdgeWeight(currentRoute[i], currentRoute[i + 1]) || 0);

      const after =
        (graph.getEdgeWeight(currentRoute[i - 1], currentRoute[i + 1]) || 0) +
        (graph.getEdgeWeight(currentRoute[i + 1], currentRoute[i]) || 0);

      if (after < before) {
        // Swap
        [currentRoute[i], currentRoute[i + 1]] = [currentRoute[i + 1], currentRoute[i]];
        improved = true;
      }
    }
  }

  return currentRoute;
}
