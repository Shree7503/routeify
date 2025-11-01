/**
 * Graph class using adjacency list representation
 * Supports weighted edges for route optimization
 */

interface GraphEdge {
  node: number;
  weight: number;
}

export class Graph {
  private adjacencyList: Map<number, GraphEdge[]>;
  private nodeCount: number;

  constructor(nodeCount: number) {
    this.nodeCount = nodeCount;
    this.adjacencyList = new Map();
    
    // Initialize adjacency list for all nodes
    for (let i = 0; i < nodeCount; i++) {
      this.adjacencyList.set(i, []);
    }
  }

  /**
   * Add weighted edge between two nodes
   * For undirected graph, adds edge in both directions
   */
  addEdge(u: number, v: number, weight: number, directed = false): void {
    if (!this.adjacencyList.has(u)) {
      this.adjacencyList.set(u, []);
    }
    
    this.adjacencyList.get(u)!.push({ node: v, weight });

    if (!directed) {
      if (!this.adjacencyList.has(v)) {
        this.adjacencyList.set(v, []);
      }
      this.adjacencyList.get(v)!.push({ node: u, weight });
    }
  }

  /**
   * Get all neighbors of a node
   */
  getNeighbors(node: number): GraphEdge[] {
    return this.adjacencyList.get(node) || [];
  }

  /**
   * Get number of nodes
   */
  getNodeCount(): number {
    return this.nodeCount;
  }

  /**
   * Get all edges in the graph
   */
  getAllEdges(): Array<{ from: number; to: number; weight: number }> {
    const edges: Array<{ from: number; to: number; weight: number }> = [];
    const seen = new Set<string>();

    for (const [from, neighbors] of this.adjacencyList.entries()) {
      for (const { node: to, weight } of neighbors) {
        const edgeKey = [from, to].sort().join('-');
        if (!seen.has(edgeKey)) {
          edges.push({ from, to, weight });
          seen.add(edgeKey);
        }
      }
    }

    return edges;
  }

  /**
   * Get weight of edge between two nodes
   */
  getEdgeWeight(u: number, v: number): number | null {
    const neighbors = this.getNeighbors(u);
    const edge = neighbors.find(e => e.node === v);
    return edge ? edge.weight : null;
  }

  /**
   * Check if edge exists
   */
  hasEdge(u: number, v: number): boolean {
    const neighbors = this.getNeighbors(u);
    return neighbors.some(e => e.node === v);
  }
}
