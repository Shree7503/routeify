import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

export interface VisualizerEvent {
  type: 'NODE_VISITED' | 'EDGE_RELAXED' | 'PQ_UPDATE' | 'MST_EDGE_ADD' | 'COST_UPDATE' | 'LOG' | 'MST_UPDATE' | 'EDGE_ADDED';
  payload: any;
  timestamp: number;
}

export interface HeapNode {
  id: number;
  priority: number;
}

export interface VisualizerState {
  isEnabled: boolean;
  events: VisualizerEvent[];
  currentNode: number | null;
  activeEdge: { from: number; to: number } | null;
  mstEdges: Array<{ from: number; to: number; weight: number }>;
  visitedNodes: Set<number>;
  heap: HeapNode[];
  totalCost: number;
  logs: string[];
}

interface VisualizerContextType {
  state: VisualizerState;
  enableVisualizer: () => void;
  disableVisualizer: () => void;
  emitEvent: (event: Omit<VisualizerEvent, 'timestamp'>) => void;
  reset: () => void;
}

const initialState: VisualizerState = {
  isEnabled: false,
  events: [],
  currentNode: null,
  activeEdge: null,
  mstEdges: [],
  visitedNodes: new Set(),
  heap: [],
  totalCost: 0,
  logs: [],
};

const VisualizerContext = createContext<VisualizerContextType | undefined>(undefined);

export const VisualizerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<VisualizerState>(initialState);

  const enableVisualizer = useCallback(() => {
    setState(prev => ({ ...prev, isEnabled: true }));
  }, []);

  const disableVisualizer = useCallback(() => {
    setState(prev => ({ ...prev, isEnabled: false }));
  }, []);

  const emitEvent = useCallback((event: Omit<VisualizerEvent, 'timestamp'>) => {
    setState(prev => {
      if (!prev.isEnabled) return prev;

      const newEvent: VisualizerEvent = {
        ...event,
        timestamp: Date.now(),
      };

      const newState = { ...prev, events: [...prev.events, newEvent] };

      switch (event.type) {
        case 'NODE_VISITED':
          newState.currentNode = event.payload.nodeId;
          newState.visitedNodes = new Set([...prev.visitedNodes, event.payload.nodeId]);
          if (event.payload.cost !== undefined) {
            newState.logs = [...prev.logs, `Node ${event.payload.nodeId} popped (cost: ${event.payload.cost.toFixed(2)})`];
          } else {
            newState.logs = [...prev.logs, `Node ${event.payload.nodeId} visited`];
          }
          break;

        case 'EDGE_RELAXED':
          newState.activeEdge = { from: event.payload.from, to: event.payload.to };
          newState.logs = [...prev.logs, `Edge (${event.payload.from}, ${event.payload.to}) relaxed (cost: ${event.payload.cost.toFixed(2)})`];
          break;

        case 'EDGE_ADDED':
          newState.activeEdge = { from: event.payload.from, to: event.payload.to };
          newState.logs = [...prev.logs, `Edge (${event.payload.from}, ${event.payload.to}) added (w=${event.payload.weight.toFixed(2)})`];
          break;

        case 'PQ_UPDATE':
          newState.heap = event.payload.heap.sort((a: HeapNode, b: HeapNode) => a.priority - b.priority);
          if (event.payload.heap.length > 0) {
            const minNode = newState.heap[0];
            newState.logs = [...prev.logs, `PQ updated: ${event.payload.heap.length} nodes (min: Node ${minNode.id}, cost ${minNode.priority.toFixed(2)})`];
          }
          break;

        case 'MST_EDGE_ADD':
          newState.mstEdges = [...prev.mstEdges, {
            from: event.payload.from,
            to: event.payload.to,
            weight: event.payload.weight,
          }];
          newState.logs = [...prev.logs, `Edge (${event.payload.from}, ${event.payload.to}) added to MST (w=${event.payload.weight.toFixed(2)})`];
          break;

        case 'MST_UPDATE':
          newState.mstEdges = event.payload.edges;
          newState.totalCost = event.payload.totalCost;
          newState.logs = [...prev.logs, `MST total cost: ${event.payload.totalCost.toFixed(2)} km`];
          break;

        case 'COST_UPDATE':
          newState.totalCost = event.payload.cost;
          newState.logs = [...prev.logs, `Total cost: ${event.payload.cost.toFixed(2)} km`];
          break;

        case 'LOG':
          newState.logs = [...prev.logs, event.payload.message];
          break;
      }

      if (newState.logs.length > 100) {
        newState.logs = newState.logs.slice(-100);
      }

      return newState;
    });
  }, []);

  const reset = useCallback(() => {
    setState(prev => ({
      ...initialState,
      isEnabled: prev.isEnabled,
    }));
  }, []);

  return (
    <VisualizerContext.Provider value={{ state, enableVisualizer, disableVisualizer, emitEvent, reset }}>
      {children}
    </VisualizerContext.Provider>
  );
};

export const useVisualizer = () => {
  const context = useContext(VisualizerContext);
  if (!context) {
    throw new Error('useVisualizer must be used within VisualizerProvider');
  }
  return context;
};
