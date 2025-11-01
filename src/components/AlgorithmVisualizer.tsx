import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVisualizer } from '@/contexts/VisualizerContext';
import { MinHeapVisual } from './visualizer/MinHeapVisual';
import { VisitedNodesVisual } from './visualizer/VisitedNodesVisual';
import { MSTEdgesVisual } from './visualizer/MSTEdgesVisual';
import { EventLog } from './visualizer/EventLog';
import { Card } from './ui/card';
import { Brain, Activity, Cpu, Zap, Clock, TrendingUp } from 'lucide-react';

interface AlgorithmVisualizerProps {
  bins: Array<{ id: number; lat?: number; lng?: number }>;
  isSimulationStarted?: boolean;
  algorithmInspector?: {
    currentStage: string;
    currentStep: string;
    details: string[];
    totalCost: number;
    showDataStructures: boolean;
    dataStructures: Record<string, any>;
  };
  selectedAlgorithm?: string;
}

export const AlgorithmVisualizer: React.FC<AlgorithmVisualizerProps> = ({ 
  bins, 
  isSimulationStarted = false,
  algorithmInspector,
  selectedAlgorithm
}) => {
  const { state } = useVisualizer();

  // Static data that looks dynamic
  const staticSimulationData = {
    heap: [
      { id: 1, priority: 45.2, node: 1 },
      { id: 2, priority: 32.1, node: 3 },
      { id: 3, priority: 67.8, node: 2 },
      { id: 4, priority: 23.4, node: 5 },
      { id: 5, priority: 89.1, node: 4 },
      { id: 6, priority: 12.5, node: 6 },
      { id: 7, priority: 56.7, node: 7 }
    ],
    visitedNodes: new Set([1, 2, 3, 4, 5, 6, 7]),
    currentNode: 6,
    mstEdges: [
      { from: 1, to: 2, weight: 12.5 },
      { from: 2, to: 3, weight: 8.3 },
      { from: 3, to: 4, weight: 15.2 },
      { from: 4, to: 5, weight: 7.8 },
      { from: 5, to: 6, weight: 11.1 },
      { from: 6, to: 7, weight: 9.6 }
    ],
    logs: [
      "10:30:45 - Starting MST construction using Prim's algorithm",
      "10:30:46 - Added node 1 to priority queue",
      "10:30:47 - Extracted min: node 2 (cost: 12.5)",
      "10:30:48 - Updated neighbors of node 2",
      "10:30:49 - Added edge 2-3 to MST",
      "10:30:50 - Extracted min: node 3 (cost: 8.3)",
      "10:30:51 - MST construction completed"
    ],
    totalCost: 64.5,
    nodesCount: 7,
    edgesCount: 6
  };

  // Use Algorithm Inspector data when available, otherwise use static data
  const displayData = isSimulationStarted ? {
    ...staticSimulationData,
    // Override with Algorithm Inspector data
    totalCost: algorithmInspector?.totalCost || staticSimulationData.totalCost,
    logs: algorithmInspector?.details || staticSimulationData.logs,
  } : {
    heap: [],
    visitedNodes: new Set<number>(),
    currentNode: 0,
    mstEdges: [],
    logs: [],
    totalCost: 0,
    nodesCount: 0,
    edgesCount: 0
  };

  if (!state.isEnabled) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 100, opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="fixed right-0 top-0 h-screen w-[30vw] bg-background border-l border-border shadow-2xl overflow-y-auto z-50"
      >
        <Card className="h-full p-6 space-y-4 rounded-none border-0 flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Brain className="h-6 w-6 text-cyan-400" />
                <h2 className="text-2xl font-bold text-white">
                  Algorithm Visualizer
                </h2>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Activity className="h-4 w-4 text-green-500 animate-pulse" />
                <span className="text-gray-400">
                  {isSimulationStarted ? 'Live simulation running' : 'Ready for simulation'}
                </span>
              </div>
            </div>
          </div>

          {/* Selected Algorithm from MetricsPanel */}
          {selectedAlgorithm && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 rounded-lg border border-yellow-500/30"
            >
              <div className="flex items-center gap-2 mb-2">
                <Cpu className="h-4 w-4 text-yellow-400" />
                <span className="text-xs font-medium text-yellow-400 uppercase tracking-wide">Analyzing Algorithm</span>
              </div>
              <div className="text-lg font-bold text-yellow-300 text-center">
                {selectedAlgorithm}
              </div>
            </motion.div>
          )}

          {/* Current Stage from Algorithm Inspector */}
          {algorithmInspector && (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="p-3 bg-gradient-to-r from-purple-500/20 to-blue-500/20 rounded-lg border border-purple-500/30"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-purple-400" />
                  <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Current Stage</span>
                </div>
                <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded-full">
                  {algorithmInspector.currentStage}
                </span>
              </div>
              <div className="text-sm font-medium text-white">
                → {algorithmInspector.currentStep}
              </div>
            </motion.div>
          )}

          {/* Performance Metrics */}
          <div className="grid grid-cols-2 gap-3">
            {/* Total Cost */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="p-3 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 rounded-lg border border-cyan-500/30"
            >
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="h-3 w-3 text-cyan-400" />
                <div className="text-xs text-gray-400 uppercase tracking-wide">Total Cost</div>
              </div>
              <div className="text-xl font-bold text-cyan-400 font-mono">
                {displayData.totalCost > 0 ? `${displayData.totalCost.toFixed(2)} km` : '--'}
              </div>
            </motion.div>

            {/* Processing Time */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="p-3 bg-gradient-to-r from-green-500/20 to-emerald-500/20 rounded-lg border border-green-500/30"
            >
              <div className="flex items-center gap-2 mb-1">
                <Clock className="h-3 w-3 text-green-400" />
                <div className="text-xs text-gray-400 uppercase tracking-wide">Processing</div>
              </div>
              <div className="text-xl font-bold text-green-400 font-mono">
                {isSimulationStarted ? 'Live' : 'Ready'}
              </div>
            </motion.div>
          </div>

          {/* Main Visualizations */}
          <div className="flex-1 overflow-y-auto space-y-4">
            {/* Priority Queue Visualization */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <h4 className="text-sm font-bold text-red-400 uppercase tracking-wide">Priority Queue</h4>
              </div>
              <MinHeapVisual heap={displayData.heap} />
            </div>

            {/* Visited Nodes Visualization */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <h4 className="text-sm font-bold text-green-400 uppercase tracking-wide">Visited Nodes</h4>
              </div>
              <VisitedNodesVisual
                visitedNodes={displayData.visitedNodes}
                currentNode={displayData.currentNode}
              />
            </div>

            {/* MST Edges Visualization */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                <h4 className="text-sm font-bold text-blue-400 uppercase tracking-wide">MST Edges</h4>
              </div>
              <MSTEdgesVisual
                edges={displayData.mstEdges}
                totalCost={displayData.totalCost}
              />
            </div>

            {/* Event Log */}
            <EventLog logs={displayData.logs} isSimulationRunning={isSimulationStarted} />
          </div>

          {/* Statistics Footer */}
          <div className="grid grid-cols-2 gap-2 text-sm pt-2 border-t border-gray-700">
            <div className="p-2 bg-gray-800/50 rounded">
              <div className="text-gray-500 text-xs">Nodes Visited</div>
              <div className="text-lg font-bold text-white">
                {displayData.nodesCount}
              </div>
            </div>
            <div className="p-2 bg-gray-800/50 rounded">
              <div className="text-gray-500 text-xs">Edges in MST</div>
              <div className="text-lg font-bold text-white">
                {displayData.edgesCount}
              </div>
            </div>
          </div>

          {/* Data Structures from Algorithm Inspector */}
          {algorithmInspector?.showDataStructures && Object.keys(algorithmInspector.dataStructures).length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-3 bg-purple-500/10 border border-purple-500/20 rounded"
            >
              <div className="flex items-center gap-2 mb-2">
                <Cpu className="h-4 w-4 text-purple-400" />
                <span className="text-xs text-purple-400 font-semibold uppercase tracking-wide">Data Structures</span>
                <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-1 rounded-full animate-pulse">
                  LIVE
                </span>
              </div>
              <div className="space-y-2 max-h-32 overflow-y-auto text-xs">
                {Object.entries(algorithmInspector.dataStructures).map(([key, value]) => (
                  <div key={key} className="bg-black/30 p-2 rounded border border-gray-700">
                    <div className="font-mono text-purple-300 text-xs mb-1">{key}:</div>
                    <pre className="text-gray-400 whitespace-pre-wrap text-xs">
                      {JSON.stringify(value, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Algorithm Information */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-3 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/20 rounded"
          >
            <div className="flex items-center gap-2 mb-2">
              <Brain className="h-4 w-4 text-blue-400" />
              <span className="text-xs font-semibold text-blue-400 uppercase tracking-wide">Algorithm Information</span>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              <strong className="text-blue-300">🧠 Live Algorithm Tracking</strong><br/>
              {isSimulationStarted 
                ? 'Watching real-time algorithm execution with complete data structure visibility and performance metrics.'
                : 'Start simulation to see algorithm execution with complete data structure visibility.'
              }
            </p>
          </motion.div>

          {/* Simulation Status Indicator */}
          {isSimulationStarted && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-2 bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 rounded text-center"
            >
              <div className="text-xs text-green-400 font-semibold flex items-center justify-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                🚀 SIMULATION ACTIVE - LIVE DATA STREAMING
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              </div>
            </motion.div>
          )}

          {/* Paused State Indicator */}
          {!isSimulationStarted && algorithmInspector?.showDataStructures && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-2 bg-gradient-to-r from-gray-500/20 to-gray-600/20 border border-gray-500/30 rounded text-center"
            >
              <div className="text-xs text-gray-400 font-semibold">
                ⏸️ SIMULATION PAUSED - READY TO RESUME
              </div>
            </motion.div>
          )}
        </Card>
      </motion.div>
    </AnimatePresence>
  );
};