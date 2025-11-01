import { Card } from '@/components/ui/card';
import { RouteMetrics } from '@/types';
import { formatDistance } from '@/utils/helpers';
import { motion } from 'framer-motion';
import { TrendingDown, MapPin, AlertTriangle, Cpu, Clock, Zap, Brain } from 'lucide-react';

interface MetricsPanelProps {
  metrics: RouteMetrics;
  isOptimizing?: boolean;
  lastUpdated?: Date;
  optimizationTime?: number;
  onAlgorithmSelect?: (algorithm: string) => void; // NEW: Connect to Algorithm Inspector
}

export function MetricsPanel({ 
  metrics, 
  isOptimizing = false, 
  lastUpdated,
  optimizationTime,
  onAlgorithmSelect // NEW: Handler for algorithm clicks
}: MetricsPanelProps) {
  const metricItems = [
    {
      label: 'Total Distance',
      value: formatDistance(metrics.totalDistance),
      icon: MapPin,
      color: 'text-blue-400',
      bgColor: 'bg-blue-400/20',
      borderColor: 'border-blue-400/30',
      description: 'Total route distance for all trucks'
    },
    {
      label: 'Number of Stops',
      value: metrics.numberOfStops.toString(),
      icon: MapPin,
      color: 'text-purple-400',
      bgColor: 'bg-purple-400/20',
      borderColor: 'border-purple-400/30',
      description: 'Total bins visited across all routes'
    },
    {
      label: 'Overflows Handled',
      value: metrics.overflowsHandled.toString(),
      icon: AlertTriangle,
      color: 'text-red-400',
      bgColor: 'bg-red-400/20',
      borderColor: 'border-red-400/30',
      description: 'High-priority overflow bins serviced'
    },
    {
      label: 'Distance Saved',
      value: `${metrics.distanceSaved.toFixed(1)}%`,
      icon: TrendingDown,
      color: 'text-green-400',
      bgColor: 'bg-green-400/20',
      borderColor: 'border-green-400/30',
      description: 'Efficiency gain vs naive routing'
    },
  ];

  // Algorithm complexity explanations
  const algorithmDetails = [
    {
      name: "MST (Prim's)",
      complexity: "O(E log V)",
      description: "Minimum Spanning Tree for cluster formation",
      useCase: "Groups nearby bins efficiently",
      color: "text-blue-400",
      bgColor: "bg-blue-400/10"
    },
    {
      name: "TSP (2-opt)",
      complexity: "O(n²)",
      description: "Traveling Salesman Problem optimization",
      useCase: "Optimizes individual truck routes",
      color: "text-purple-400",
      bgColor: "bg-purple-400/10"
    },
    {
      name: "Dijkstra's",
      complexity: "O(E log V)",
      description: "Shortest path between nodes",
      useCase: "Finds optimal paths between bins",
      color: "text-cyan-400",
      bgColor: "bg-cyan-400/10"
    },
    {
      name: "Reroute (Greedy)",
      complexity: "O(n)",
      description: "Real-time route adjustments",
      useCase: "Handles overflow bins dynamically",
      color: "text-emerald-400",
      bgColor: "bg-emerald-400/10"
    }
  ];

  // Performance indicators
  const getEfficiencyLevel = (saved: number) => {
    if (saved >= 25) return { level: "Excellent", color: "text-green-400", bg: "bg-green-400/20", border: "border-green-400/30" };
    if (saved >= 15) return { level: "Good", color: "text-blue-400", bg: "bg-blue-400/20", border: "border-blue-400/30" };
    if (saved >= 5) return { level: "Fair", color: "text-yellow-400", bg: "bg-yellow-400/20", border: "border-yellow-400/30" };
    return { level: "Needs Improvement", color: "text-red-400", bg: "bg-red-400/20", border: "border-red-400/30" };
  };

  const efficiency = getEfficiencyLevel(metrics.distanceSaved);

  // Handle algorithm click
  const handleAlgorithmClick = (algorithmName: string) => {
    if (onAlgorithmSelect) {
      onAlgorithmSelect(algorithmName);
    }
  };

  return (
    <Card className="p-6 bg-gray-900 border border-gray-700 shadow-2xl">
      <div className="space-y-6">
        {/* Header with Status */}
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">
              Route Optimization Metrics
            </h2>
            <p className="text-sm text-gray-400">
              Real-time algorithm performance and efficiency analysis
            </p>
          </div>
          {isOptimizing && (
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="flex items-center gap-2 px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm font-medium border border-blue-500/30"
            >
              <Zap className="h-4 w-4" />
              Optimizing...
            </motion.div>
          )}
        </div>

        {/* Performance Summary */}
        <div className="p-4 rounded-lg bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-white mb-1">Efficiency Rating</h3>
              <p className="text-sm text-gray-400">
                {metrics.distanceSaved > 0 ? 
                  `Saving ${metrics.distanceSaved.toFixed(1)}% distance vs baseline` :
                  'Baseline routing efficiency'
                }
              </p>
            </div>
            <div className={`px-3 py-1 rounded-full ${efficiency.bg} ${efficiency.color} font-medium border ${efficiency.border}`}>
              {efficiency.level}
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-4">
          {metricItems.map((item, index) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="group relative"
            >
              <div className={`p-4 rounded-lg bg-gray-800 border ${item.borderColor} hover:border-blue-400/50 transition-all duration-200 hover:shadow-lg hover:shadow-blue-500/10`}>
                <div className="flex items-start justify-between mb-3">
                  <div className={`p-2 rounded-lg ${item.bgColor}`}>
                    <item.icon className={`h-4 w-4 ${item.color}`} />
                  </div>
                  {item.label === 'Distance Saved' && metrics.distanceSaved > 0 && (
                    <TrendingDown className="h-4 w-4 text-green-400" />
                  )}
                </div>
                <div className="text-2xl font-bold text-white mb-1">{item.value}</div>
                <div className="text-sm text-gray-300">{item.label}</div>
                
                {/* Hover effect */}
                <div className="absolute inset-0 bg-blue-500/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Algorithm Performance */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-400" />
            <h3 className="text-lg font-semibold text-white">Algorithm Performance</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {algorithmDetails.map((algo, index) => (
              <motion.div
                key={algo.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`p-3 rounded-lg bg-gray-800 border border-gray-700 hover:border-purple-400/30 transition-colors ${algo.bgColor} cursor-pointer hover:scale-105 transform transition-transform`}
                onClick={() => handleAlgorithmClick(algo.name)}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className={`font-medium text-sm ${algo.color}`}>{algo.name}</span>
                  <code className="px-2 py-1 bg-gray-700 text-gray-300 rounded text-xs font-mono border border-gray-600">
                    {algo.complexity}
                  </code>
                </div>
                <p className="text-xs text-gray-400 mb-1">{algo.description}</p>
                <p className="text-xs text-blue-400 font-medium">{algo.useCase}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Active Algorithms */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-blue-400" />
            <h3 className="text-lg font-semibold text-white">Active Algorithms</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {metrics.algorithmsUsed.map((algo, index) => (
              <motion.div
                key={algo}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
                className="px-3 py-2 rounded-full bg-blue-500/20 text-blue-300 text-sm font-medium border border-blue-500/30 flex items-center gap-2 hover:bg-blue-500/30 transition-colors cursor-pointer"
                onClick={() => handleAlgorithmClick(algo)}
              >
                <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                {algo}
              </motion.div>
            ))}
          </div>
        </div>

        {/* Performance Stats */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          {optimizationTime && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-800 border border-gray-700">
              <Clock className="h-4 w-4 text-gray-400" />
              <div>
                <div className="text-gray-400">Optimization Time</div>
                <div className="font-medium text-white">{optimizationTime}ms</div>
              </div>
            </div>
          )}
          {lastUpdated && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-800 border border-gray-700">
              <Zap className="h-4 w-4 text-gray-400" />
              <div>
                <div className="text-gray-400">Last Updated</div>
                <div className="font-medium text-white">
                  {lastUpdated.toLocaleTimeString()}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* System Status */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={`flex items-center justify-center gap-2 p-3 rounded-lg border ${
            isOptimizing 
              ? 'bg-blue-500/20 border-blue-500/30 text-blue-300'
              : 'bg-green-500/20 border-green-500/30 text-green-300'
          }`}
        >
          <div className={`w-2 h-2 rounded-full ${
            isOptimizing ? 'bg-blue-400 animate-pulse' : 'bg-green-400'
          }`} />
          <span className="text-sm font-medium">
            {isOptimizing ? 'Optimization in Progress...' : 'System Operational'}
          </span>
        </motion.div>

        {/* Complexity Legend */}
        <div className="p-3 rounded-lg bg-gray-800 border border-gray-700">
          <h4 className="text-sm font-semibold text-gray-300 mb-2">Complexity Legend</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              <span className="text-gray-400">O(log n): Excellent</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-500"></div>
              <span className="text-gray-400">O(n): Good</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
              <span className="text-gray-400">O(n log n): Fair</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-red-500"></div>
              <span className="text-gray-400">O(n²): Poor</span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}