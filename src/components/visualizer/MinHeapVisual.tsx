import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HeapNode } from '@/contexts/VisualizerContext';

interface MinHeapVisualProps {
  heap: HeapNode[];
}

export const MinHeapVisual: React.FC<MinHeapVisualProps> = ({ heap }) => {
  const sorted = [...heap].sort((a, b) => a.priority - b.priority);

  return (
    <div className="space-y-2 p-4 bg-gray-900/50 rounded-lg border border-gray-700">
      <h4 className="text-sm font-bold text-yellow-400 uppercase tracking-wide">Priority Queue</h4>
      <div className="space-y-1 max-h-48 overflow-y-auto">
        {sorted.length === 0 ? (
          <div className="text-gray-500 text-sm italic py-4 text-center">
            Queue empty
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {sorted.map((node, index) => (
              <motion.div
                key={`${node.id}-${node.priority}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                className={`flex items-center justify-between p-2 rounded ${
                  index === 0
                    ? 'bg-yellow-500/20 border border-yellow-500/40'
                    : 'bg-gray-800 border border-gray-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    index === 0
                      ? 'bg-yellow-500 text-black'
                      : 'bg-gray-700 text-white'
                  }`}>
                    {node.id}
                  </div>
                  <span className="text-sm text-white font-medium">Node {node.id}</span>
                </div>
                <span className="text-sm font-bold text-cyan-400 font-mono">
                  {Number.isFinite(node.priority) ? node.priority.toFixed(2) : '∞'}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};
