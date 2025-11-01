import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface MSTEdgesVisualProps {
  edges: Array<{ from: number; to: number; weight: number }>;
  totalCost: number;
}

export const MSTEdgesVisual: React.FC<MSTEdgesVisualProps> = ({ edges, totalCost }) => {
  if (edges.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2 p-4 bg-gray-900/50 rounded-lg border border-gray-700">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-green-400 uppercase tracking-wide">MST Edges</h4>
        {totalCost > 0 && (
          <span className="text-xs text-gray-400">
            Total: <span className="text-green-400 font-bold">{totalCost.toFixed(2)}</span>
          </span>
        )}
      </div>
      <div className="space-y-1 max-h-40 overflow-y-auto">
        <AnimatePresence mode="popLayout">
          {edges.map((edge, index) => (
            <motion.div
              key={`${edge.from}-${edge.to}-${index}`}
              initial={{ opacity: 0, x: -10, backgroundColor: 'rgba(34, 197, 94, 0.3)' }}
              animate={{ opacity: 1, x: 0, backgroundColor: 'rgba(31, 41, 55, 1)' }}
              transition={{ duration: 0.3 }}
              className="flex items-center justify-between p-2 bg-gray-800 rounded border border-gray-700 text-sm"
            >
              <span className="text-white font-mono">
                ({edge.from}, {edge.to})
              </span>
              <span className="text-green-400 font-bold font-mono">
                {edge.weight.toFixed(2)}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
