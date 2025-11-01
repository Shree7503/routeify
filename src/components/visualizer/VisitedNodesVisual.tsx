import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface VisitedNodesVisualProps {
  visitedNodes: Set<number>;
  currentNode: number | null;
}

export const VisitedNodesVisual: React.FC<VisitedNodesVisualProps> = ({
  visitedNodes,
  currentNode
}) => {
  const nodes = Array.from(visitedNodes).sort((a, b) => a - b);

  if (nodes.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2 p-4 bg-gray-900/50 rounded-lg border border-gray-700">
      <h4 className="text-sm font-bold text-blue-400 uppercase tracking-wide">Visited Nodes</h4>
      <div className="flex flex-wrap gap-2">
        <AnimatePresence>
          {nodes.map((nodeId) => (
            <motion.div
              key={nodeId}
              initial={{ scale: 0, opacity: 0 }}
              animate={{
                scale: 1,
                opacity: 1,
              }}
              exit={{ scale: 0, opacity: 0 }}
              className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                nodeId === currentNode
                  ? 'bg-cyan-500 text-black animate-pulse'
                  : 'bg-gray-700 text-white'
              }`}
            >
              {nodeId}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
