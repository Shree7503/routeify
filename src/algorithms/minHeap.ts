/**
 * MinHeap implementation for Prim's MST and Dijkstra's algorithm
 * Array-based binary heap with O(log n) insert and extract-min
 */

interface HeapNode {
  id: number;
  priority: number;
}

export class MinHeap {
  private heap: HeapNode[] = [];
  private positions: Map<number, number> = new Map(); // id -> index

  get size(): number {
    return this.heap.length;
  }

  isEmpty(): boolean {
    return this.heap.length === 0;
  }

  /**
   * Insert element with priority - O(log n)
   */
  insert(id: number, priority: number): void {
    const node: HeapNode = { id, priority };
    this.heap.push(node);
    this.positions.set(id, this.heap.length - 1);
    this.bubbleUp(this.heap.length - 1);
  }

  /**
   * Extract minimum element - O(log n)
   */
  extractMin(): HeapNode | null {
    if (this.isEmpty()) return null;

    const min = this.heap[0];
    const last = this.heap.pop()!;

    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.positions.set(last.id, 0);
      this.bubbleDown(0);
    }

    this.positions.delete(min.id);
    return min;
  }

  /**
   * Decrease priority of element - O(log n)
   */
  decreasePriority(id: number, newPriority: number): void {
    const index = this.positions.get(id);
    if (index === undefined) return;

    if (newPriority < this.heap[index].priority) {
      this.heap[index].priority = newPriority;
      this.bubbleUp(index);
    }
  }

  /**
   * Check if element exists in heap
   */
  contains(id: number): boolean {
    return this.positions.has(id);
  }

  private bubbleUp(index: number): void {
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      
      if (this.heap[index].priority >= this.heap[parentIndex].priority) {
        break;
      }

      this.swap(index, parentIndex);
      index = parentIndex;
    }
  }

  private bubbleDown(index: number): void {
    while (true) {
      let minIndex = index;
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;

      if (
        leftChild < this.heap.length &&
        this.heap[leftChild].priority < this.heap[minIndex].priority
      ) {
        minIndex = leftChild;
      }

      if (
        rightChild < this.heap.length &&
        this.heap[rightChild].priority < this.heap[minIndex].priority
      ) {
        minIndex = rightChild;
      }

      if (minIndex === index) break;

      this.swap(index, minIndex);
      index = minIndex;
    }
  }

  private swap(i: number, j: number): void {
    const temp = this.heap[i];
    this.heap[i] = this.heap[j];
    this.heap[j] = temp;

    this.positions.set(this.heap[i].id, i);
    this.positions.set(this.heap[j].id, j);
  }
}
