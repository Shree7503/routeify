import { useState, useEffect, useCallback, useRef } from 'react';
import { MapView } from '@/components/MapView';
import { ControlPanel } from '@/components/ControlPanel';
import { MetricsPanel } from '@/components/MetricsPanel';
import { AlgorithmVisualizer } from '@/components/AlgorithmVisualizer';
import { GarbageBin, Truck, RouteMetrics, AlgorithmType, Edge } from '@/types';
import { sampleBins, sampleDepot, CITY_CENTER } from '@/data/sampleBins';
import { generateRandomBins, createDepot, getTruckColor } from '@/utils/helpers';
import { euclideanDistance } from '@/utils/distance';
import { Graph } from '@/algorithms/graph';
import { tspApproximation, nearestNeighbor, calculateRouteDistance } from '@/algorithms/tspApprox';
import { dijkstra } from '@/algorithms/dijkstra';
import { dijkstraVisual } from '@/algorithms/dijkstraVisual';
import { primMST } from '@/algorithms/mst';
import { primMSTVisual } from '@/algorithms/mstVisual';
import { kMeansClustering } from '@/algorithms/clustering';
import { cheapestInsertion } from '@/algorithms/insertion';
import { useVisualizer } from '@/contexts/VisualizerContext';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const Index = () => {
  const [bins, setBins] = useState<GarbageBin[]>(sampleBins);
  const [depot] = useState(sampleDepot);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [routes, setRoutes] = useState<number[][]>([]);
  const [mstEdges, setMstEdges] = useState<Edge[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [simulationSpeed, setSimulationSpeed] = useState(3);
  const [numberOfTrucks, setNumberOfTrucks] = useState(2);
  const [nextBinId, setNextBinId] = useState(Math.max(...sampleBins.map(b => b.id)) + 1);
  const [algorithmType, setAlgorithmType] = useState<AlgorithmType>('TSP_APPROX');
  const [showMST, setShowMST] = useState(false);
  const [highlightedBin, setHighlightedBin] = useState<number | null>(null);
  
  // NEW STATES FOR CONNECTIONS
  const [selectedAlgorithm, setSelectedAlgorithm] = useState<string>('');
  const [optimizationTime, setOptimizationTime] = useState<number>(0);
  const [lastOptimized, setLastOptimized] = useState<Date>(new Date());

  const [metrics, setMetrics] = useState<RouteMetrics>({
    totalDistance: 0,
    numberOfStops: 0,
    overflowsHandled: 0,
    distanceSaved: 0,
    algorithmsUsed: [],
  });

  // Algorithm Inspector State
  const [algorithmInspector, setAlgorithmInspector] = useState({
    currentStage: 'Ready',
    currentStep: 'Waiting for route generation...',
    details: [] as string[],
    totalCost: 0,
    showDataStructures: false,
    dataStructures: {} as Record<string, any>,
  });
  
  const truckEventsRef = useRef<Array<Array<any>>>([]);
  const truckEventIndicesRef = useRef<Array<number>>([]);
  const simulationInterval = useRef<NodeJS.Timeout | null>(null);
  const graphRef = useRef<Graph | null>(null);
  
  // Visualizer integration
  const { state: visualizerState, enableVisualizer, disableVisualizer, emitEvent, reset: resetVisualizer } = useVisualizer();

  // Update Algorithm Inspector - MOVED BEFORE useCallback functions that use it
  const updateAlgorithmInspector = useCallback((updates: Partial<typeof algorithmInspector>) => {
    setAlgorithmInspector(prev => ({ ...prev, ...updates }));
  }, []);

  // NEW: Update Algorithm Inspector with current metrics
  const updateInspectorWithMetrics = useCallback(() => {
    updateAlgorithmInspector({
      dataStructures: {
        ...algorithmInspector.dataStructures,
        performanceMetrics: {
          totalDistance: metrics.totalDistance,
          numberOfStops: metrics.numberOfStops,
          overflowsHandled: metrics.overflowsHandled,
          distanceSaved: metrics.distanceSaved,
          algorithmsUsed: metrics.algorithmsUsed,
          efficiency: metrics.distanceSaved >= 25 ? 'Excellent' : 
                     metrics.distanceSaved >= 15 ? 'Good' : 
                     metrics.distanceSaved >= 5 ? 'Fair' : 'Needs Improvement'
        },
        routeStatistics: {
          totalBins: bins.length,
          activeTrucks: trucks.length,
          totalRoutes: routes.length,
          averageRouteLength: routes.length > 0 ? metrics.numberOfStops / routes.length : 0
        }
      }
    });
  }, [metrics, bins.length, trucks.length, routes.length, algorithmInspector.dataStructures, updateAlgorithmInspector]);

  // Update Algorithm Inspector when metrics change
  useEffect(() => {
    if (metrics.totalDistance > 0) {
      updateInspectorWithMetrics();
    }
  }, [metrics, updateInspectorWithMetrics]);

  // NEW: Helper functions for algorithm complexities
  const getAlgorithmComplexity = useCallback((algorithm: string) => {
    const complexities: Record<string, string> = {
      "MST (Prim's)": "O(E log V)",
      "TSP (2-opt)": "O(n²)",
      "Dijkstra's": "O(E log V)",
      "Reroute (Greedy)": "O(n)",
      "Prim's MST": "O(E log V)",
      "TSP Approximation": "O(n² log n)",
      "Nearest Neighbor": "O(n²)",
      "2-opt Improvement": "O(n²)",
      "K-Means Clustering": "O(n*k*i)",
      "DFS Preorder": "O(V + E)"
    };
    return complexities[algorithm] || "O(1)";
  }, []);

  const getAlgorithmSpaceComplexity = useCallback((algorithm: string) => {
    const complexities: Record<string, string> = {
      "MST (Prim's)": "O(V)",
      "TSP (2-opt)": "O(n)",
      "Dijkstra's": "O(V)",
      "Reroute (Greedy)": "O(1)",
      "Prim's MST": "O(V)",
      "TSP Approximation": "O(n)",
      "Nearest Neighbor": "O(n)",
      "2-opt Improvement": "O(n)",
      "K-Means Clustering": "O(n + k)",
      "DFS Preorder": "O(V)"
    };
    return complexities[algorithm] || "O(1)";
  }, []);

  // NEW: Handler for algorithm selection from MetricsPanel
  const handleAlgorithmSelect = useCallback((algorithm: string) => {
    setSelectedAlgorithm(algorithm);
    setLastOptimized(new Date());
    
    // Update Algorithm Inspector with selected algorithm details
    updateAlgorithmInspector({
      currentStage: 'Algorithm Analysis',
      currentStep: `Analyzing ${algorithm} performance...`,
      details: [
        `Selected algorithm: ${algorithm}`,
        `Time Complexity: ${getAlgorithmComplexity(algorithm)}`,
        `Space Complexity: ${getAlgorithmSpaceComplexity(algorithm)}`,
        `Current Distance: ${metrics.totalDistance.toFixed(2)} km`,
        `Distance Saved: ${metrics.distanceSaved.toFixed(1)}%`,
        `Stops: ${metrics.numberOfStops}`,
        `Overflows Handled: ${metrics.overflowsHandled}`
      ],
      totalCost: metrics.totalDistance,
      showDataStructures: true,
      dataStructures: {
        selectedAlgorithm: algorithm,
        timeComplexity: getAlgorithmComplexity(algorithm),
        spaceComplexity: getAlgorithmSpaceComplexity(algorithm),
        currentMetrics: {
          totalDistance: metrics.totalDistance,
          numberOfStops: metrics.numberOfStops,
          overflowsHandled: metrics.overflowsHandled,
          distanceSaved: metrics.distanceSaved,
          algorithmsUsed: metrics.algorithmsUsed
        },
        performance: {
          nodesProcessed: bins.length,
          edgesProcessed: bins.length * (bins.length - 1) / 2,
          executionTime: `${optimizationTime}ms`,
          efficiency: metrics.distanceSaved >= 25 ? 'Excellent' : 
                     metrics.distanceSaved >= 15 ? 'Good' : 
                     metrics.distanceSaved >= 5 ? 'Fair' : 'Needs Improvement'
        }
      }
    });

    toast.info(`Analyzing ${algorithm}`, {
      description: `Current: ${metrics.totalDistance.toFixed(2)} km, Saved: ${metrics.distanceSaved.toFixed(1)}%`,
    });
  }, [updateAlgorithmInspector, metrics, bins.length, optimizationTime, getAlgorithmComplexity, getAlgorithmSpaceComplexity]);

  // Toggle Data Structures (now controls visualizer)
  const handleToggleDataStructures = useCallback((show: boolean) => {
    updateAlgorithmInspector({ showDataStructures: show });
    if (show) {
      enableVisualizer();
    } else {
      disableVisualizer();
    }
  }, [updateAlgorithmInspector, enableVisualizer, disableVisualizer]);

  // Build complete graph from bins
  const buildGraph = useCallback((binsData: GarbageBin[]) => {
    const nodeCount = binsData.length;
    const graph = new Graph(nodeCount);

    // Add edges between all pairs (complete graph)
    for (let i = 0; i < nodeCount; i++) {
      for (let j = i + 1; j < nodeCount; j++) {
        const distance = euclideanDistance(
          binsData[i].lat,
          binsData[i].lng,
          binsData[j].lat,
          binsData[j].lng
        );
        graph.addEdge(i, j, distance);
      }
    }

    return graph;
  }, []);

  // Regenerate routes after bin changes
  const regenerateRoutesAfterBinChange = useCallback(async (updatedBins: GarbageBin[], graph: Graph) => {
    if (updatedBins.length === 0) return;

    let algorithmsUsed: string[] = [];
    let totalDistance = 0;
    let newRoutes: number[][] = [];

    if (numberOfTrucks === 1) {
      let result;

      if (algorithmType === 'MST') {
        const mstResult = visualizerState.isEnabled
          ? await primMSTVisual(graph, 0, emitEvent)
          : primMST(graph, 0);
        result = { route: mstResult.visitedOrder, totalDistance: mstResult.totalWeight };
        algorithmsUsed = ['Prim\'s MST'];
      } else if (algorithmType === 'DIJKSTRA') {
        const dijkstraResult = visualizerState.isEnabled
          ? await dijkstraVisual(graph, 0, emitEvent)
          : dijkstra(graph, 0);
        const route = Array.from({ length: updatedBins.length }, (_, i) => i);
        const distance = route.reduce((sum, nodeId) => sum + (dijkstraResult.distances.get(nodeId) || 0), 0);
        result = { route, totalDistance: distance };
        algorithmsUsed = ['Dijkstra\'s Shortest Path'];
      } else if (algorithmType === 'NEAREST_NEIGHBOR') {
        result = nearestNeighbor(graph, 0);
        algorithmsUsed = ['Nearest Neighbor'];
      } else {
        result = tspApproximation(graph, 0);
        algorithmsUsed = ['TSP Approximation', '2-opt'];
      }

      newRoutes = [result.route];
      totalDistance = result.totalDistance;
    } else {
      const clusters = kMeansClustering(updatedBins, numberOfTrucks);
      algorithmsUsed = ['K-Means Clustering', 'TSP'];

      clusters.forEach((cluster) => {
        if (cluster.bins.length === 0) return;
        const clusterBins = cluster.bins.map(id => updatedBins.find(b => b.id === id)!);
        const clusterGraph = buildGraph(clusterBins);
        const result = tspApproximation(clusterGraph, 0);
        const mappedRoute = result.route.map(i => cluster.bins[i]);
        newRoutes.push(mappedRoute);
        totalDistance += result.totalDistance;
      });
    }

    // Update trucks
    const newTrucks: Truck[] = newRoutes.map((route, index) => ({
      id: index,
      currentLat: depot.lat,
      currentLng: depot.lng,
      route,
      capacity: 1000,
      currentLoad: 0,
      color: getTruckColor(index),
    }));

    setTrucks(newTrucks);
    setRoutes(newRoutes);

    const naiveDistance = updatedBins.length * euclideanDistance(
      depot.lat, depot.lng, 
      updatedBins[0].lat, updatedBins[0].lng
    ) * 2;
    const actualSaved = ((naiveDistance - totalDistance) / naiveDistance) * 100;
    
    const newMetrics = {
      totalDistance,
      numberOfStops: updatedBins.length,
      overflowsHandled: 0,
      distanceSaved: Math.max(0, actualSaved),
      algorithmsUsed,
    };
    
    setMetrics(newMetrics);

    // Update Algorithm Inspector with new metrics
    updateAlgorithmInspector({
      totalCost: totalDistance,
      dataStructures: {
        ...algorithmInspector.dataStructures,
        performanceMetrics: {
          totalDistance,
          numberOfStops: updatedBins.length,
          overflowsHandled: 0,
          distanceSaved: Math.max(0, actualSaved),
          algorithmsUsed,
        }
      }
    });
  }, [numberOfTrucks, algorithmType, depot, buildGraph, algorithmInspector.dataStructures, updateAlgorithmInspector]);

  // Add Bin
  const handleAddBin = useCallback(() => {
    const newBin: GarbageBin = {
      id: nextBinId,
      lat: CITY_CENTER.lat + (Math.random() - 0.5) * 0.1,
      lng: CITY_CENTER.lng + (Math.random() - 0.5) * 0.1,
      fillLevel: Math.random() * 50,
      capacity: 100,
      lastCollection: new Date(),
    };
    setBins(prev => {
      const updatedBins = [...prev, newBin];
      // Auto-regenerate routes after bin addition
      setTimeout(() => {
        if (routes.length > 0) {
          const graph = buildGraph(updatedBins);
          graphRef.current = graph;
          regenerateRoutesAfterBinChange(updatedBins, graph);
        }
      }, 0);
      return updatedBins;
    });
    setNextBinId(prev => prev + 1);
    toast.success('Bin added!', {
      description: `Bin #${newBin.id} added and routes updated`,
    });
  }, [nextBinId, routes.length, buildGraph]);

  // Delete Last Bin
  const handleDeleteBin = useCallback(() => {
    if (bins.length <= 1) {
      toast.error('Cannot delete', {
        description: 'At least one bin is required',
      });
      return;
    }
    const deletedBin = bins[bins.length - 1];
    const deletedBinId = deletedBin.id;
    
    setBins(prev => {
      const updatedBins = prev.slice(0, -1);
      
      // Remove deleted bin from all routes
      setRoutes(prevRoutes => {
        const cleanedRoutes = prevRoutes.map(route => 
          route.filter(binId => binId !== deletedBinId)
        ).filter(route => route.length > 0);
        return cleanedRoutes;
      });
      
      // Update trucks to remove deleted bin from their routes
      setTrucks(prevTrucks => 
        prevTrucks.map(truck => ({
          ...truck,
          route: truck.route.filter(binId => binId !== deletedBinId)
        }))
      );
      
      // Rebuild graph and regenerate routes
      if (updatedBins.length > 0 && routes.length > 0) {
        setTimeout(() => {
          const graph = buildGraph(updatedBins);
          graphRef.current = graph;
          regenerateRoutesAfterBinChange(updatedBins, graph);
        }, 0);
      }
      
      return updatedBins;
    });
    
    toast.success('Bin deleted!', {
      description: `Bin #${deletedBinId} removed and routes updated`,
    });
  }, [bins, routes.length, buildGraph]);

  // Handle Bin Position Change (from drag-and-drop)
  const handleBinPositionChange = useCallback((binId: number, newLat: number, newLng: number) => {
    setBins(prev => {
      const updatedBins = prev.map(bin => 
        bin.id === binId ? { ...bin, lat: newLat, lng: newLng } : bin
      );
      
      // Auto-regenerate routes after bin movement
      if (routes.length > 0) {
        setTimeout(() => {
          const graph = buildGraph(updatedBins);
          graphRef.current = graph;
          regenerateRoutesAfterBinChange(updatedBins, graph);
        }, 0);
      }
      
      return updatedBins;
    });
    
    toast.info('Bin moved - Routes auto-updated');
  }, [routes.length, buildGraph]);

  // Handle Truck Count Change with 100 limit
  const handleTruckCountChange = useCallback((count: number) => {
    if (count > 100) {
      toast.error('Truck limit reached (100)');
      return;
    }
    setNumberOfTrucks(count);
  }, []);

  // Generate optimized routes
  const generateRoutes = useCallback(async () => {
    if (bins.length === 0) return;

    const startTime = performance.now();
    
    updateAlgorithmInspector({
      currentStage: 'Building Graph',
      currentStep: 'Creating complete graph from bins...',
      details: [`Total bins: ${bins.length}`, 'Calculating pairwise distances...'],
      totalCost: 0,
    });

    const graph = buildGraph(bins);
    graphRef.current = graph;

    let algorithmsUsed: string[] = [];
    let totalDistance = 0;
    let newRoutes: number[][] = [];
    let mstEdgesResult: Edge[] = [];

    if (numberOfTrucks === 1) {
      // Single truck - use selected algorithm
      let result;

      if (algorithmType === 'MST') {
        updateAlgorithmInspector({
          currentStage: 'MST Construction',
          currentStep: 'Running Prim\'s Algorithm...',
          details: ['Building minimum spanning tree', 'Starting from depot...'],
        });

        const mstResult = visualizerState.isEnabled
          ? await primMSTVisual(graph, 0, emitEvent)
          : primMST(graph, 0);
        result = { route: mstResult.visitedOrder, totalDistance: mstResult.totalWeight, mstEdges: mstResult.edges };
        algorithmsUsed = ['Prim\'s MST'];

        updateAlgorithmInspector({
          currentStage: 'MST Construction',
          currentStep: 'MST completed',
          details: [
            `Total MST cost: ${mstResult.totalWeight.toFixed(2)} km`,
            `Edges added: ${mstResult.edges.length}`,
            'Converting to TSP route...'
          ],
          totalCost: mstResult.totalWeight,
        });
      } else if (algorithmType === 'DIJKSTRA') {
        updateAlgorithmInspector({
          currentStage: 'Dijkstra\'s Algorithm',
          currentStep: 'Computing shortest paths...',
          details: ['Running Dijkstra from depot', 'Finding optimal paths to all bins...'],
        });

        const dijkstraResult = visualizerState.isEnabled
          ? await dijkstraVisual(graph, 0, emitEvent)
          : dijkstra(graph, 0);
        const route = Array.from({ length: bins.length }, (_, i) => i);
        const totalDistance = route.reduce((sum, nodeId) => {
          return sum + (dijkstraResult.distances.get(nodeId) || 0);
        }, 0);

        result = { route, totalDistance, mstEdges: [] };
        algorithmsUsed = ['Dijkstra\'s Shortest Path'];

        updateAlgorithmInspector({
          currentStage: 'Dijkstra\'s Algorithm',
          currentStep: 'Shortest paths computed',
          details: [
            `Total path cost: ${totalDistance.toFixed(2)} km`,
            `Nodes processed: ${bins.length}`,
            'All shortest paths calculated'
          ],
          totalCost: totalDistance,
        });
      } else if (algorithmType === 'NEAREST_NEIGHBOR') {
        updateAlgorithmInspector({
          currentStage: 'Nearest Neighbor',
          currentStep: 'Building route greedily...',
          details: ['Starting from depot', 'Always choosing closest unvisited bin...'],
        });

        result = nearestNeighbor(graph, 0);
        algorithmsUsed = ['Nearest Neighbor'];

        updateAlgorithmInspector({
          currentStage: 'Nearest Neighbor',
          currentStep: 'Route completed',
          details: [
            `Route distance: ${result.totalDistance.toFixed(2)} km`,
            `Bins visited: ${result.route.length}`
          ],
          totalCost: result.totalDistance,
        });
      } else if (algorithmType === 'TSP_APPROX') {
        updateAlgorithmInspector({
          currentStage: 'TSP Approximation',
          currentStep: 'Building MST + DFS Preorder...',
          details: ['Step 1: Construct MST using Prim\'s', 'Step 2: DFS traversal for route'],
        });

        result = tspApproximation(graph, 0);
        algorithmsUsed = ['Prim\'s MST', 'DFS Preorder', '2-opt'];
        mstEdgesResult = result.mstEdges.map(e => ({ ...e, weight: 0 }));

        updateAlgorithmInspector({
          currentStage: 'TSP Approximation',
          currentStep: 'Route optimization complete',
          details: [
            `Initial route: ${result.totalDistance.toFixed(2)} km`,
            'Applying 2-opt improvements...',
            'Final route calculated'
          ],
          totalCost: result.totalDistance,
        });
      } else {
        updateAlgorithmInspector({
          currentStage: '2-opt Optimization',
          currentStep: 'Improving existing route...',
          details: ['Checking edge swaps', 'Reducing crossovers...'],
        });

        result = tspApproximation(graph, 0);
        algorithmsUsed = ['2-opt Improvement'];

        updateAlgorithmInspector({
          currentStage: '2-opt Optimization',
          currentStep: 'Optimization complete',
          details: [
            `Final distance: ${result.totalDistance.toFixed(2)} km`,
            'Local optima reached'
          ],
          totalCost: result.totalDistance,
        });
      }

      newRoutes = [result.route];
      totalDistance = result.totalDistance;
      setMstEdges(mstEdgesResult);
    } else {
      // Multiple trucks - use K-means clustering + TSP per cluster
      updateAlgorithmInspector({
        currentStage: 'K-Means Clustering',
        currentStep: `Clustering ${bins.length} bins into ${numberOfTrucks} groups...`,
        details: ['Initializing centroids', 'Assigning bins to clusters...'],
      });

      const clusters = kMeansClustering(bins, numberOfTrucks);
      algorithmsUsed = ['K-Means Clustering', 'Prim\'s MST', '2-opt'];

      updateAlgorithmInspector({
        currentStage: 'Cluster Optimization',
        currentStep: 'Solving TSP for each cluster...',
        details: [
          `Clusters created: ${clusters.length}`,
          'Applying TSP approximation per cluster...'
        ],
      });

      clusters.forEach((cluster, index) => {
        if (cluster.bins.length === 0) return;

        const clusterBins = cluster.bins.map(id => bins.find(b => b.id === id)!);
        const clusterGraph = buildGraph(clusterBins);
        
        const result = tspApproximation(clusterGraph, 0);
        
        // Map back to original bin IDs
        const mappedRoute = result.route.map(i => cluster.bins[i]);
        newRoutes.push(mappedRoute);
        totalDistance += result.totalDistance;
      });

      updateAlgorithmInspector({
        currentStage: 'Multi-Route Complete',
        currentStep: 'All cluster routes optimized',
        details: [
          `Total clusters: ${clusters.length}`,
          `Combined distance: ${totalDistance.toFixed(2)} km`,
          'Ready for simulation'
        ],
        totalCost: totalDistance,
      });
    }

    // Create trucks
    const newTrucks: Truck[] = newRoutes.map((route, index) => ({
      id: index,
      currentLat: depot.lat,
      currentLng: depot.lng,
      route,
      capacity: 1000,
      currentLoad: 0,
      color: getTruckColor(index),
    }));

    setTrucks(newTrucks);
    setRoutes(newRoutes);
    
    // Calculate actual distance saved
    const naiveDistance = bins.length * euclideanDistance(
      depot.lat, depot.lng, 
      bins[0].lat, bins[0].lng
    ) * 2;
    const actualSaved = ((naiveDistance - totalDistance) / naiveDistance) * 100;
    
    // NEW: Set optimization time
    const endTime = performance.now();
    const executionTime = Math.round(endTime - startTime);
    setOptimizationTime(executionTime);
    setLastOptimized(new Date());

    const newMetrics = {
      totalDistance,
      numberOfStops: bins.length,
      overflowsHandled: 0,
      distanceSaved: Math.max(0, actualSaved),
      algorithmsUsed,
    };

    setMetrics(newMetrics);

    // Update Algorithm Inspector with complete metrics
    updateAlgorithmInspector({
      currentStage: 'Ready for Simulation',
      currentStep: 'Routes generated successfully!',
      details: [
        `Total distance: ${totalDistance.toFixed(2)} km`,
        `Trucks deployed: ${newTrucks.length}`,
        `Algorithm: ${algorithmsUsed.join(' + ')}`,
        `Optimization time: ${executionTime}ms`,
        `Distance saved: ${actualSaved.toFixed(1)}%`,
        `Total stops: ${bins.length}`
      ],
      totalCost: totalDistance,
      dataStructures: {
        ...algorithmInspector.dataStructures,
        performanceMetrics: newMetrics,
        routeStatistics: {
          totalBins: bins.length,
          activeTrucks: newTrucks.length,
          totalRoutes: newRoutes.length,
          averageRouteLength: newRoutes.length > 0 ? bins.length / newRoutes.length : 0,
          optimizationTime: executionTime
        }
      }
    });

    toast.success('Routes optimized!', {
      description: `Generated ${numberOfTrucks} truck route(s) covering ${bins.length} bins in ${executionTime}ms`,
    });
  }, [bins, numberOfTrucks, algorithmType, depot, buildGraph, updateAlgorithmInspector, algorithmInspector.dataStructures]);

  // Track bins that have overflowed
  const overflowedBinsRef = useRef<Set<number>>(new Set());

  // Simulate bin fill levels increasing
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setBins(prevBins => {
        const newBins = prevBins.map(bin => {
          const newFillLevel = Math.min(100, bin.fillLevel + (Math.random() * 2 * simulationSpeed) / 10);
          
          // Check for overflow at 80%
          if (newFillLevel >= 80 && bin.fillLevel < 80) {
            setHighlightedBin(bin.id);
            overflowedBinsRef.current.add(bin.id);
            handleOverflow(bin.id);
            setTimeout(() => setHighlightedBin(null), 2000);
          }
          
          return { ...bin, fillLevel: newFillLevel };
        });
        return newBins;
      });
    }, 1000 / simulationSpeed);

    simulationInterval.current = interval;
    return () => clearInterval(interval);
  }, [isRunning, simulationSpeed]);

  // Simulate trucks moving and servicing bins
  useEffect(() => {
    if (!isRunning || trucks.length === 0) return;

    const interval = setInterval(() => {
      setTrucks(prevTrucks => {
        let servicedOverflows = 0;
        
        const updatedTrucks = prevTrucks.map(truck => {
          if (truck.route.length === 0) return truck;

          // Simple simulation: move truck along route
          const currentRouteIndex = Math.floor(Date.now() / 3000) % truck.route.length;
          const currentBinId = truck.route[currentRouteIndex];
          const currentBin = bins.find(b => b.id === currentBinId);

          if (currentBin) {
            // Service overflowing bins
            if (overflowedBinsRef.current.has(currentBinId) && currentBin.fillLevel >= 80) {
              overflowedBinsRef.current.delete(currentBinId);
              servicedOverflows++;
              
              // Reset bin fill level
              setBins(prevBins => 
                prevBins.map(b => 
                  b.id === currentBinId ? { ...b, fillLevel: 10 } : b
                )
              );

              toast.success(`Truck #${truck.id + 1} serviced overflow at Bin #${currentBinId}`);
            }

            return {
              ...truck,
              currentLat: currentBin.lat,
              currentLng: currentBin.lng,
            };
          }

          return truck;
        });

        // Update overflow counter if any bins were serviced
        if (servicedOverflows > 0) {
          setMetrics(prev => {
            const newMetrics = {
              ...prev,
              overflowsHandled: prev.overflowsHandled + servicedOverflows,
            };
            
            // Update Algorithm Inspector with new overflow count
            updateAlgorithmInspector({
              dataStructures: {
                ...algorithmInspector.dataStructures,
                performanceMetrics: newMetrics
              }
            });
            
            return newMetrics;
          });
        }

        return updatedTrucks;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, trucks.length, bins, algorithmInspector.dataStructures, updateAlgorithmInspector]);

  // Handle bin overflow - dynamic rerouting
  const handleOverflow = useCallback((binId: number) => {
    if (!graphRef.current || routes.length === 0) return;

    const graph = graphRef.current;
    
    updateAlgorithmInspector({
      currentStage: 'Dynamic Rerouting',
      currentStep: `Handling overflow at Bin #${binId}...`,
      details: ['Overflow detected!', 'Finding optimal insertion point...'],
    });

    // Find which route (if any) contains this bin
    const routeIndex = routes.findIndex(route => route.includes(binId));
    
    if (routeIndex === -1) {
      // Bin not in any route - add to nearest route using greedy insertion
      let minDelta = Infinity;
      let bestRouteIndex = 0;
      let bestNewRoute: number[] = [];

      routes.forEach((route, index) => {
        const result = cheapestInsertion(route, binId, graph);
        if (result.addedDistance < minDelta) {
          minDelta = result.addedDistance;
          bestRouteIndex = index;
          bestNewRoute = result.newRoute;
        }
      });

      // Update routes
      const newRoutes = [...routes];
      newRoutes[bestRouteIndex] = bestNewRoute;
      setRoutes(newRoutes);

      // Update truck route
      setTrucks(prevTrucks => 
        prevTrucks.map((truck, idx) => 
          idx === bestRouteIndex ? { ...truck, route: bestNewRoute } : truck
        )
      );

      // Recalculate total distance for updated routes
      const newTotalDistance = newRoutes.reduce((sum, route, idx) => {
        if (route.length < 2) return sum;
        let routeDistance = 0;
        for (let i = 0; i < route.length - 1; i++) {
          const fromBin = bins.find(b => b.id === route[i]);
          const toBin = bins.find(b => b.id === route[i + 1]);
          if (fromBin && toBin) {
            routeDistance += euclideanDistance(fromBin.lat, fromBin.lng, toBin.lat, toBin.lng);
          }
        }
        return sum + routeDistance;
      }, 0);

      setMetrics(prev => {
        const newMetrics = {
          ...prev,
          totalDistance: newTotalDistance,
        };
        
        // Update Algorithm Inspector with new distance
        updateAlgorithmInspector({
          totalCost: newTotalDistance,
          dataStructures: {
            ...algorithmInspector.dataStructures,
            performanceMetrics: newMetrics
          }
        });
        
        return newMetrics;
      });

      updateAlgorithmInspector({
        currentStage: 'Dynamic Rerouting',
        currentStep: `Bin #${binId} added to Truck ${bestRouteIndex + 1}`,
        details: [
          `Added distance: ${minDelta.toFixed(2)} km`,
          'Route updated successfully!',
          'Waiting for truck to service overflow...',
        ],
      });

      toast.warning(`Bin #${binId} overflow detected!`, {
        description: `Route adjusted - Truck #${bestRouteIndex + 1} will service`,
      });
    } else {
      // Bin already in route - just alert
      toast.warning(`Bin #${binId} overflow!`, {
        description: `Truck #${routeIndex + 1} is en route to service this bin`,
      });
    }
  }, [routes, bins, algorithmInspector.dataStructures, updateAlgorithmInspector]);

  // Start simulation
  const handleStart = () => {
    if (trucks.length === 0) {
      toast.error('Generate routes first!');
      return;
    }
    setIsRunning(true);
    updateAlgorithmInspector({
      currentStage: 'Simulation Running',
      currentStep: 'Trucks following optimized routes...',
      details: [
        'Monitoring bin fill levels',
        'Ready for dynamic rerouting...',
        `Current distance: ${metrics.totalDistance.toFixed(2)} km`,
        `Distance saved: ${metrics.distanceSaved.toFixed(1)}%`,
        `Overflows handled: ${metrics.overflowsHandled}`
      ],
    });
    toast.info('Simulation started');

    if (visualizerState.isEnabled && graphRef.current) {
      const graph = graphRef.current;
      (async () => {
        let truckEvents: Array<Array<any>> = [];
        if (numberOfTrucks === 1) {
          let events: any[] = [];
          const eventCollector = (event: any) => events.push(event);
          if (algorithmType === 'MST') {
            await import('@/algorithms/mstVisual').then(m => m.primMSTVisual(graph, 0, eventCollector));
          } else if (algorithmType === 'DIJKSTRA') {
            await import('@/algorithms/dijkstraVisual').then(m => m.dijkstraVisual(graph, 0, eventCollector));
          } else if (algorithmType === 'TSP_APPROX') {
            await import('@/algorithms/tspApproxVisual').then(m => m.tspApproximationVisual(graph, 0, eventCollector));
          } else if (algorithmType === 'NEAREST_NEIGHBOR') {
            await import('@/algorithms/nearestNeighborVisual').then(m => m.nearestNeighborVisual(graph, 0, eventCollector));
          } else if (algorithmType === 'TWO_OPT') {
            const nn = await import('@/algorithms/nearestNeighborVisual').then(m => m.nearestNeighborVisual(graph, 0, eventCollector));
            await import('@/algorithms/twoOptVisual').then(m => m.twoOptVisual(nn.route, graph, eventCollector));
          }
          truckEvents = [events];
        } else {
          const { kMeansClustering } = await import('@/algorithms/clustering');
          const clusters = kMeansClustering(bins, numberOfTrucks);
          for (let i = 0; i < clusters.length; i++) {
            const cluster = clusters[i];
            if (cluster.bins.length === 0) {
              truckEvents.push([]);
              continue;
            }
            const clusterBins = cluster.bins.map(id => bins.find(b => b.id === id)!);
            const clusterGraph = buildGraph(clusterBins);
            let events: any[] = [];
            const eventCollector = (event: any) => events.push(event);
            if (algorithmType === 'TSP_APPROX') {
              await import('@/algorithms/tspApproxVisual').then(m => m.tspApproximationVisual(clusterGraph, 0, eventCollector));
            } else if (algorithmType === 'NEAREST_NEIGHBOR') {
              await import('@/algorithms/nearestNeighborVisual').then(m => m.nearestNeighborVisual(clusterGraph, 0, eventCollector));
            } else if (algorithmType === 'TWO_OPT') {
              const nn = await import('@/algorithms/nearestNeighborVisual').then(m => m.nearestNeighborVisual(clusterGraph, 0, eventCollector));
              await import('@/algorithms/twoOptVisual').then(m => m.twoOptVisual(nn.route, clusterGraph, eventCollector));
            } else if (algorithmType === 'MST') {
              await import('@/algorithms/mstVisual').then(m => m.primMSTVisual(clusterGraph, 0, eventCollector));
            } else if (algorithmType === 'DIJKSTRA') {
              await import('@/algorithms/dijkstraVisual').then(m => m.dijkstraVisual(clusterGraph, 0, eventCollector));
            }
            truckEvents.push(events);
          }
        }
        truckEventsRef.current = truckEvents;
        truckEventIndicesRef.current = Array(truckEvents.length).fill(0);
      })();
    }
  };

  // Pause simulation
  const handlePause = () => {
    setIsRunning(false);
    updateAlgorithmInspector({
      currentStage: 'Simulation Paused',
      currentStep: 'Simulation paused',
      details: [
        'Ready to resume...',
        `Current distance: ${metrics.totalDistance.toFixed(2)} km`,
        `Distance saved: ${metrics.distanceSaved.toFixed(1)}%`,
        `Overflows handled: ${metrics.overflowsHandled}`
      ],
    });
    toast.info('Simulation paused');
  };

  // Reset simulation
  const handleReset = () => {
    setIsRunning(false);
    overflowedBinsRef.current.clear();
    resetVisualizer();
    setBins(generateRandomBins(15, CITY_CENTER.lat, CITY_CENTER.lng, 5));
    setTrucks([]);
    setRoutes([]);
    setMstEdges([]);
    const resetMetrics = {
      totalDistance: 0,
      numberOfStops: 0,
      overflowsHandled: 0,
      distanceSaved: 0,
      algorithmsUsed: [],
    };
    setMetrics(resetMetrics);
    // NEW: Reset connection states
    setSelectedAlgorithm('');
    setOptimizationTime(0);
    setLastOptimized(new Date());
    updateAlgorithmInspector({
      currentStage: 'Ready',
      currentStep: 'Waiting for route generation...',
      details: [],
      totalCost: 0,
      showDataStructures: false,
      dataStructures: {
        performanceMetrics: resetMetrics,
        routeStatistics: {
          totalBins: 0,
          activeTrucks: 0,
          totalRoutes: 0,
          averageRouteLength: 0
        }
      }
    });
    toast.success('Simulation reset');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50"
      >
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gradient">
                Routeify
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Real-time DSA visualization with dynamic route optimization
              </p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
              <div className="w-2 h-2 rounded-full bg-primary" />
              <span className="text-sm font-medium text-primary">Live Simulation</span>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Map View - Takes 6 columns */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-6 h-[700px]"
          >
            <MapView
              bins={bins}
              depot={depot}
              trucks={trucks}
              routes={routes}
              mstEdges={mstEdges}
              showMST={showMST}
              highlightedBin={highlightedBin}
              isRunning={isRunning}
              onBinPositionChange={handleBinPositionChange}
            />
          </motion.div>

          {/* Control Panel - Takes 3 columns */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-3"
          >
            <ControlPanel
              isRunning={isRunning}
              simulationSpeed={simulationSpeed}
              numberOfTrucks={numberOfTrucks}
              algorithmType={algorithmType}
              showMST={showMST}
              algorithmInspector={algorithmInspector}
              onStart={handleStart}
              onPause={handlePause}
              onReset={handleReset}
              onGenerateRoute={generateRoutes}
              onSpeedChange={setSimulationSpeed}
              onTruckCountChange={handleTruckCountChange}
              onAlgorithmChange={setAlgorithmType}
              onToggleMST={setShowMST}
              onToggleDataStructures={handleToggleDataStructures}
              onAddBin={handleAddBin}
              onDeleteBin={handleDeleteBin}
            />
          </motion.div>

          {/* Metrics Panel - Takes 3 columns */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-3"
          >
            <MetricsPanel 
              metrics={metrics}
              isOptimizing={isRunning}
              lastUpdated={lastOptimized}
              optimizationTime={optimizationTime}
              onAlgorithmSelect={handleAlgorithmSelect} // NEW: Connected!
            />
          </motion.div>
        </div>
      </main>

      {/* Algorithm Visualizer Panel - Side panel */}
      <AlgorithmVisualizer 
        bins={bins} 
        isSimulationStarted={isRunning}
        algorithmInspector={algorithmInspector}
        selectedAlgorithm={selectedAlgorithm} // NEW: Connected!
        currentMetrics={metrics} // NEW: Pass metrics directly
      />
    </div>
  );
};

export default Index;