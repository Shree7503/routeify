/**
 * K-Means Clustering Algorithm
 * Used for dividing bins among multiple trucks
 * Time Complexity: O(nki) where i = iterations
 */

import { GarbageBin } from '@/types';
import { euclideanDistance } from '@/utils/distance';

export interface Cluster {
  centroid: { lat: number; lng: number };
  bins: number[]; // Bin IDs
}

/**
 * K-Means clustering to divide bins among k trucks
 */
export function kMeansClustering(
  bins: GarbageBin[],
  k: number,
  maxIterations = 100
): Cluster[] {
  if (bins.length === 0 || k <= 0) return [];
  if (k >= bins.length) {
    // Each bin is its own cluster
    return bins.map(bin => ({
      centroid: { lat: bin.lat, lng: bin.lng },
      bins: [bin.id],
    }));
  }

  // Initialize centroids randomly
  const centroids: { lat: number; lng: number }[] = [];
  const usedIndices = new Set<number>();
  
  while (centroids.length < k) {
    const idx = Math.floor(Math.random() * bins.length);
    if (!usedIndices.has(idx)) {
      centroids.push({ lat: bins[idx].lat, lng: bins[idx].lng });
      usedIndices.add(idx);
    }
  }

  let clusters: Cluster[] = [];
  let iterations = 0;
  let changed = true;

  while (changed && iterations < maxIterations) {
    // Assign bins to nearest centroid
    const newClusters: Cluster[] = centroids.map(c => ({
      centroid: c,
      bins: [],
    }));

    for (const bin of bins) {
      let minDist = Infinity;
      let closestCluster = 0;

      for (let i = 0; i < centroids.length; i++) {
        const dist = euclideanDistance(
          bin.lat,
          bin.lng,
          centroids[i].lat,
          centroids[i].lng
        );
        
        if (dist < minDist) {
          minDist = dist;
          closestCluster = i;
        }
      }

      newClusters[closestCluster].bins.push(bin.id);
    }

    // Update centroids
    changed = false;
    for (let i = 0; i < k; i++) {
      if (newClusters[i].bins.length === 0) continue;

      const clusterBins = newClusters[i].bins.map(id => 
        bins.find(b => b.id === id)!
      );

      const newLat =
        clusterBins.reduce((sum, b) => sum + b.lat, 0) / clusterBins.length;
      const newLng =
        clusterBins.reduce((sum, b) => sum + b.lng, 0) / clusterBins.length;

      if (
        Math.abs(newLat - centroids[i].lat) > 0.0001 ||
        Math.abs(newLng - centroids[i].lng) > 0.0001
      ) {
        changed = true;
        centroids[i] = { lat: newLat, lng: newLng };
      }

      newClusters[i].centroid = { lat: newLat, lng: newLng };
    }

    clusters = newClusters;
    iterations++;
  }

  return clusters;
}

/**
 * Balance clusters to ensure roughly equal number of bins per truck
 */
export function balanceClusters(
  bins: GarbageBin[],
  clusters: Cluster[]
): Cluster[] {
  const avgSize = Math.floor(bins.length / clusters.length);
  
  // Sort clusters by size
  const sortedClusters = [...clusters].sort((a, b) => b.bins.length - a.bins.length);
  
  // Transfer bins from large clusters to small ones
  for (let i = 0; i < sortedClusters.length; i++) {
    const cluster = sortedClusters[i];
    
    while (cluster.bins.length > avgSize + 1) {
      // Find smallest cluster
      const smallestCluster = sortedClusters.reduce((min, c) => 
        c.bins.length < min.bins.length ? c : min
      );
      
      if (smallestCluster === cluster) break;
      
      // Move furthest bin to smallest cluster
      const bin = cluster.bins.pop();
      if (bin !== undefined) {
        smallestCluster.bins.push(bin);
      }
    }
  }
  
  return sortedClusters;
}
