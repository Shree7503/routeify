import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal } from 'lucide-react';

interface EventLogProps {
  logs: string[];
  isSimulationRunning?: boolean;
}

export const EventLog: React.FC<EventLogProps> = ({ logs, isSimulationRunning = false }) => {
  const logEndRef = useRef<HTMLDivElement>(null);

  // Use provided logs or show empty state
  const displayLogs = isSimulationRunning ? logs : [];

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [displayLogs]);

  return (
    <div className="space-y-2 p-4 bg-gray-900/50 rounded-lg border border-gray-700">
      <div className="flex items-center gap-2">
        <Terminal className="h-4 w-4 text-green-500" />
        <h4 className="text-sm font-bold text-green-400 uppercase tracking-wide">Event Log</h4>
        {isSimulationRunning ? (
          <span className="text-xs text-green-500 bg-green-500/20 px-2 py-1 rounded animate-pulse">
            ● LIVE
          </span>
        ) : (
          <span className="text-xs text-gray-500 bg-gray-500/20 px-2 py-1 rounded">
            ● PAUSED
          </span>
        )}
      </div>
      <div className="bg-black rounded-lg p-3 h-64 overflow-y-auto font-mono text-xs border border-gray-800">
        {displayLogs.length === 0 ? (
          <div className="text-gray-600 italic">
            {isSimulationRunning ? 'Starting simulation...' : 'Simulation paused. Click Start to see logs.'}
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {displayLogs.map((log, index) => (
              <motion.div
                key={`${index}-${log}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.15 }}
                className="text-green-400 mb-1 leading-relaxed"
              >
                → {log}
              </motion.div>
            ))}
          </AnimatePresence>
        )}
        <div ref={logEndRef} />
      </div>
    </div>
  );
};