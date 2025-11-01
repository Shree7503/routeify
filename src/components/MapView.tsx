import { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { GarbageBin, Depot, Truck, Edge } from '@/types';
import { getFillColor } from '@/utils/distance';

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface MapViewProps {
  bins: GarbageBin[];
  depot: Depot;
  trucks: Truck[];
  routes: number[][];
  mstEdges?: Edge[];
  showMST?: boolean;
  highlightedBin?: number | null;
  isRunning?: boolean;
  onBinPositionChange?: (binId: number, newLat: number, newLng: number) => void;
}

interface TruckPosition {
  lat: number;
  lng: number;
  routeIndex: number;
  progress: number;
}

export function MapView({
  bins,
  depot,
  trucks,
  routes,
  mstEdges = [],
  showMST = false,
  highlightedBin,
  isRunning = false,
  onBinPositionChange,
}: MapViewProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const binMarkersRef = useRef<Map<number, L.Marker>>(new Map());
  const routeLinesRef = useRef<L.Polyline[]>([]);
  const mstLinesRef = useRef<L.Polyline[]>([]);
  const truckMarkersRef = useRef<Map<number, L.Marker>>(new Map());
  const trailLinesRef = useRef<Map<number, L.Polyline>>(new Map());
  const animationFrameRef = useRef<number | null>(null);
  
  const [truckPositions, setTruckPositions] = useState<Map<number, TruckPosition>>(new Map());
  const [isDragging, setIsDragging] = useState<number | null>(null);
  const [binPositions, setBinPositions] = useState<Map<number, { lat: number; lng: number }>>(new Map());
  const [animationSpeed, setAnimationSpeed] = useState<number>(0.02);

  // Initialize map with natural earth-like theme
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current).setView(
      [depot.lat, depot.lng],
      13
    );

    // OpenStreetMap with natural colors
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [depot]);

  // Initialize bin positions from props - ONLY ONCE when component mounts
  useEffect(() => {
    const initialPositions = new Map<number, { lat: number; lng: number }>();
    bins.forEach(bin => {
      initialPositions.set(bin.id, { lat: bin.lat, lng: bin.lng });
    });
    setBinPositions(initialPositions);
  }, []); // Empty dependency array - only run once on mount

  // Get actual position (uses local state if available, falls back to props)
  const getBinPosition = useCallback((binId: number) => {
    const localPosition = binPositions.get(binId);
    if (localPosition) {
      return localPosition;
    }
    // Fallback to original bin data if no local position
    const bin = bins.find(b => b.id === binId);
    return bin ? { lat: bin.lat, lng: bin.lng } : { lat: 0, lng: 0 };
  }, [binPositions, bins]);

  // Create custom bin icons with drag functionality
  const createBinIcon = useCallback((bin: GarbageBin, isHighlighted: boolean = false, isBeingDragged: boolean = false) => {
    const color = getFillColor(bin.fillLevel);
    const size = isBeingDragged ? 16 : (isHighlighted ? 14 : 12);
    
    return L.divIcon({
      className: `bin-marker ${isBeingDragged ? 'dragging' : ''}`,
      html: `
        <div style="
          width: ${size * 2}px;
          height: ${size * 2}px;
          border-radius: 50%;
          background: ${color};
          border: ${isBeingDragged ? '3px solid #dc2626' : isHighlighted ? '3px solid #1e40af' : '2px solid #1f2937'};
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          cursor: ${isRunning ? 'default' : 'move'};
          opacity: ${isBeingDragged ? 0.7 : 0.9};
          font-size: ${size * 0.6}px;
          color: white;
          font-weight: bold;
        ">
          ${bin.fillLevel > 80 ? '🔴' : bin.fillLevel > 50 ? '🟠' : '🟢'}
        </div>
      `,
      iconSize: [size * 2, size * 2],
      iconAnchor: [size, size],
    });
  }, [isRunning]);

  // Update bin markers with drag-and-drop functionality
  useEffect(() => {
    if (!mapRef.current) return;

    // Remove old markers
    binMarkersRef.current.forEach(marker => marker.remove());
    binMarkersRef.current.clear();

    // Add new markers with drag functionality
    bins.forEach(bin => {
      const isHighlighted = highlightedBin === bin.id;
      const isBeingDragged = isDragging === bin.id;
      const position = getBinPosition(bin.id);

      const icon = createBinIcon(bin, isHighlighted, isBeingDragged);
      
      const marker = L.marker([position.lat, position.lng], { 
        icon,
        draggable: !isRunning,
      }).addTo(mapRef.current!);

      // Add drag events
      if (!isRunning) {
        marker.on('dragstart', () => {
          setIsDragging(bin.id);
        });

        marker.on('drag', (e) => {
          const latlng = e.target.getLatLng();
          // Real-time update while dragging
          marker.setLatLng(latlng);
        });

        marker.on('dragend', (e) => {
          const latlng = e.target.getLatLng();
          setIsDragging(null);
          
          // Update LOCAL state to override hardcoded values
          setBinPositions(prev => new Map(prev).set(bin.id, { lat: latlng.lat, lng: latlng.lng }));
          
          // Notify parent component
          if (onBinPositionChange) {
            onBinPositionChange(bin.id, latlng.lat, latlng.lng);
          }
        });
      }

      marker.bindPopup(`
        <div class="p-3 min-w-[180px] bg-white border border-gray-300 rounded-lg shadow-lg">
          <div class="font-bold text-lg mb-2 text-gray-900 border-b pb-2">🗑️ Bin #${bin.id}</div>
          <div class="space-y-2 mt-2">
            <div class="flex justify-between items-center">
              <span class="text-gray-600 font-medium">Fill Level:</span>
              <span class="font-bold text-lg ${bin.fillLevel > 80 ? 'text-red-600' : bin.fillLevel > 50 ? 'text-orange-500' : 'text-green-600'}">
                ${bin.fillLevel.toFixed(0)}%
              </span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-gray-600 font-medium">Status:</span>
              <span class="font-semibold ${bin.fillLevel > 80 ? 'text-red-600' : bin.fillLevel > 50 ? 'text-orange-500' : 'text-green-600'}">
                ${bin.fillLevel > 80 ? '🔴 Overflow' : bin.fillLevel > 50 ? '🟠 High' : '🟢 Normal'}
              </span>
            </div>
            ${!isRunning ? `
            <div class="mt-3 p-2 bg-blue-50 rounded border border-blue-200">
              <div class="text-sm text-blue-700 font-medium text-center">
                👆 Drag to move
              </div>
            </div>
            ` : ''}
          </div>
        </div>
      `);

      binMarkersRef.current.set(bin.id, marker);
    });
  }, [bins, highlightedBin, isDragging, isRunning, createBinIcon, onBinPositionChange, getBinPosition]);

  // Update depot marker with natural colors
  useEffect(() => {
    if (!mapRef.current) return;

    const depotIcon = L.divIcon({
      className: 'depot-marker',
      html: `
        <div style="
          background: linear-gradient(135deg, #059669, #047857);
          width: 32px;
          height: 32px;
          border-radius: 50%;
          border: 3px solid #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(5, 150, 105, 0.4);
          font-size: 18px;
          color: white;
          font-weight: bold;
        ">
          🏢
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    L.marker([depot.lat, depot.lng], { icon: depotIcon })
      .addTo(mapRef.current)
      .bindPopup(`
        <div class="p-3 min-w-[160px] bg-white border border-gray-200 rounded-lg shadow-lg">
          <div class="font-bold text-lg mb-2 text-gray-900">🏢 ${depot.name}</div>
          <div class="text-gray-600">Depot Location</div>
        </div>
      `);
  }, [depot, mapRef.current]);

  // Update MST edges with natural green colors - USE LOCAL POSITIONS
  useEffect(() => {
    if (!mapRef.current) return;

    // Remove old MST lines
    mstLinesRef.current.forEach(line => line.remove());
    mstLinesRef.current = [];

    if (showMST && mstEdges.length > 0) {
      mstEdges.forEach(edge => {
        const fromPosition = getBinPosition(edge.from);
        const toPosition = getBinPosition(edge.to);

        const line = L.polyline(
          [[fromPosition.lat, fromPosition.lng], [toPosition.lat, toPosition.lng]],
          {
            color: '#065f46', // Deep forest green
            weight: 4,
            opacity: 0.8,
            dashArray: '8, 12',
            className: 'mst-line'
          }
        ).addTo(mapRef.current);

        mstLinesRef.current.push(line);
      });
    }
  }, [showMST, mstEdges, getBinPosition]);

  // Update route lines with earthy but vibrant colors - USE LOCAL POSITIONS
  useEffect(() => {
    if (!mapRef.current) return;

    // Remove old route lines
    routeLinesRef.current.forEach(line => line.remove());
    routeLinesRef.current = [];

    // Earth-toned but vibrant color palette
    const routeColors = [
      '#2563eb', // Deep blue
      '#dc2626', // Rich red
      '#7c3aed', // Royal purple
      '#ea580c', // Terracotta orange
      '#059669', // Forest green
      '#ca8a04', // Golden amber
    ];

    // Draw new routes
    routes.forEach((route, truckIndex) => {
      if (route.length < 2) return;

      const truckColor = trucks[truckIndex]?.color || routeColors[truckIndex % routeColors.length];
      const coordinates: [number, number][] = [];

      // Add depot as start
      coordinates.push([depot.lat, depot.lng]);

      // Add all bins in route
      route.forEach(binId => {
        const position = getBinPosition(binId);
        coordinates.push([position.lat, position.lng]);
      });

      // Return to depot
      coordinates.push([depot.lat, depot.lng]);

      const line = L.polyline(coordinates, {
        color: truckColor,
        weight: 5,
        opacity: 0.85,
        dashArray: route.length > 8 ? '10, 8' : undefined,
        className: 'route-line'
      }).addTo(mapRef.current);

      routeLinesRef.current.push(line);
    });
  }, [routes, depot, trucks, getBinPosition]);

  // Initialize truck positions when routes are generated
  useEffect(() => {
    if (routes.length > 0 && trucks.length > 0) {
      const initialPositions = new Map<number, TruckPosition>();
      trucks.forEach((truck, index) => {
        initialPositions.set(index, {
          lat: depot.lat,
          lng: depot.lng,
          routeIndex: 0,
          progress: 0,
        });
      });
      setTruckPositions(initialPositions);
    }
  }, [routes.length, trucks.length, depot]);

  // Animate trucks along routes - USE LOCAL POSITIONS - SUPER FAST
  useEffect(() => {
    if (!isRunning || routes.length === 0 || !mapRef.current) return;

    // Much faster animation - removed deltaTime dependency for consistent speed
    let animationProgress = 0;

    const animate = () => {
      setTruckPositions(prevPositions => {
        const newPositions = new Map(prevPositions);

        routes.forEach((route, truckIndex) => {
          if (route.length === 0) return;

          const currentPos = prevPositions.get(truckIndex) || {
            lat: depot.lat,
            lng: depot.lng,
            routeIndex: 0,
            progress: 0,
          };

          // Build full path: depot -> bins -> depot
          const fullPath: { lat: number; lng: number }[] = [
            { lat: depot.lat, lng: depot.lng },
            ...route.map(binId => {
              const position = getBinPosition(binId);
              return { lat: position.lat, lng: position.lng };
            }),
            { lat: depot.lat, lng: depot.lng },
          ];

          let newProgress = currentPos.progress + animationSpeed;
          let newRouteIndex = currentPos.routeIndex;

          // Move to next segment if progress >= 1
          if (newProgress >= 1) {
            newProgress = 0;
            newRouteIndex = (newRouteIndex + 1) % (fullPath.length - 1);
          }

          // Interpolate position
          const from = fullPath[newRouteIndex];
          const to = fullPath[newRouteIndex + 1] || fullPath[0];
          const newLat = from.lat + (to.lat - from.lat) * newProgress;
          const newLng = from.lng + (to.lng - from.lng) * newProgress;

          newPositions.set(truckIndex, {
            lat: newLat,
            lng: newLng,
            routeIndex: newRouteIndex,
            progress: newProgress,
          });
        });

        return newPositions;
      });

      animationProgress += animationSpeed;
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isRunning, routes, depot, getBinPosition, animationSpeed]);

  // Update truck markers with animated positions
  useEffect(() => {
    if (!mapRef.current) return;

    truckMarkersRef.current.forEach(marker => marker.remove());
    truckMarkersRef.current.clear();

    trucks.forEach((truck, index) => {
      const position = truckPositions.get(index);
      const lat = position?.lat || truck.currentLat;
      const lng = position?.lng || truck.currentLng;

      const truckIcon = L.divIcon({
        className: 'truck-marker',
        html: `
          <div style="
            background: ${truck.color};
            width: 40px;
            height: 40px;
            border-radius: 50%;
            border: 4px solid #fff;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 6px 16px rgba(0,0,0,0.3);
            font-size: 22px;
            position: relative;
            z-index: 1000;
            color: white;
            font-weight: bold;
            animation: pulse 1s infinite;
          ">
            🚛
            <style>
              @keyframes pulse {
                0% { transform: scale(1); }
                50% { transform: scale(1.1); }
                100% { transform: scale(1); }
              }
            </style>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      const marker = L.marker([lat, lng], {
        icon: truckIcon,
        zIndexOffset: 1000,
      }).addTo(mapRef.current);

      marker.bindPopup(`
        <div class="p-3 min-w-[180px] bg-white border border-gray-300 rounded-lg shadow-lg">
          <div class="font-bold text-lg mb-3 text-gray-900 border-b pb-2">🚛 Truck #${truck.id + 1}</div>
          <div class="space-y-2">
            <div class="flex justify-between items-center">
              <span class="text-gray-600 font-medium">Current Load:</span>
              <span class="font-bold text-blue-600">${truck.currentLoad}/${truck.capacity}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-gray-600 font-medium">Remaining Stops:</span>
              <span class="font-bold text-green-600">${truck.route.length}</span>
            </div>
            <div class="mt-2 p-2 bg-blue-50 rounded border border-blue-200">
              <div class="text-sm text-blue-700 font-medium">⚡ Fast Mode</div>
            </div>
          </div>
        </div>
      `);

      truckMarkersRef.current.set(truck.id, marker);

      // Add trail effect - USE LOCAL POSITIONS
      if (position && routes[index] && isRunning) {
        const route = routes[index];
        const fullPath: [number, number][] = [
          [depot.lat, depot.lng],
          ...route.map(binId => {
            const position = getBinPosition(binId);
            return [position.lat, position.lng] as [number, number];
          }),
        ];

        // Add current position to show traveled path
        const traveledPath = fullPath.slice(0, position.routeIndex + 1);
        if (traveledPath.length > 0) {
          traveledPath.push([lat, lng]);
        }

        // Remove old trail
        const oldTrail = trailLinesRef.current.get(index);
        if (oldTrail) oldTrail.remove();

        // Add new trail
        if (traveledPath.length > 1) {
          const trail = L.polyline(traveledPath, {
            color: truck.color,
            weight: 8,
            opacity: 0.4,
            dashArray: '15, 15',
            className: 'truck-trail'
          }).addTo(mapRef.current);
          trailLinesRef.current.set(index, trail);
        }
      }
    });

    // Cleanup trails when simulation stops
    if (!isRunning) {
      trailLinesRef.current.forEach(trail => trail.remove());
      trailLinesRef.current.clear();
    }
  }, [trucks, truckPositions, isRunning, routes, depot, getBinPosition]);

  return (
    <div className="relative w-full h-full">
      <div 
        ref={mapContainerRef} 
        className="w-full h-full rounded-xl overflow-hidden shadow-xl border-2 border-gray-300" 
      />
      
      {/* Status Panel */}
      <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-lg border border-gray-200">
        <div className="text-sm font-semibold text-gray-700 flex items-center gap-2">
          <span>🗺️ Natural View</span>
          {isRunning && (
            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">⚡ Fast Mode</span>
          )}
        </div>
        {isDragging && (
          <div className="text-xs text-green-600 font-medium mt-1">
            🖱️ Dragging Bin #{isDragging}
          </div>
        )}
      </div>
      
      {/* Speed Control */}
      {isRunning && (
        <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-lg border border-gray-200">
          <div className="text-sm font-semibold text-gray-700 mb-1">🚀 Speed</div>
          <div className="flex gap-2">
            <button 
              onClick={() => setAnimationSpeed(0.01)}
              className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
            >
              Fast
            </button>
            <button 
              onClick={() => setAnimationSpeed(0.02)}
              className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200"
            >
              Faster
            </button>
            <button 
              onClick={() => setAnimationSpeed(0.05)}
              className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
            >
              Turbo
            </button>
          </div>
        </div>
      )}
      
      {/* Drag Instructions */}
      {!isRunning && (
        <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-lg border border-gray-200 max-w-xs">
          <div className="text-sm font-semibold text-gray-700 mb-1">🖱️ Drag & Drop</div>
          <div className="text-xs text-gray-600">
            Click and drag bins to new locations
          </div>
        </div>
      )}
    </div>
  );
}