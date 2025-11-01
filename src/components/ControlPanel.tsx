import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Play, Pause, RotateCw, Zap, GitBranch, Truck, Brain, Code, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { AlgorithmType } from '@/types';

interface ControlPanelProps {
  isRunning: boolean;
  simulationSpeed: number;
  numberOfTrucks: number;
  algorithmType: AlgorithmType;
  showMST: boolean;
  algorithmInspector: {
    currentStage: string;
    currentStep: string;
    details: string[];
    totalCost: number;
    showDataStructures: boolean;
    dataStructures: Record<string, any>;
  };
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onGenerateRoute: () => void;
  onSpeedChange: (speed: number) => void;
  onTruckCountChange: (count: number) => void;
  onAlgorithmChange: (type: AlgorithmType) => void;
  onToggleMST: (show: boolean) => void;
  onToggleDataStructures: (show: boolean) => void;
  onAddBin: () => void;
  onDeleteBin: () => void;
}

export function ControlPanel({
  isRunning,
  simulationSpeed,
  numberOfTrucks,
  algorithmType,
  showMST,
  algorithmInspector,
  onStart,
  onPause,
  onReset,
  onGenerateRoute,
  onSpeedChange,
  onTruckCountChange,
  onAlgorithmChange,
  onToggleMST,
  onToggleDataStructures,
  onAddBin,
  onDeleteBin,
}: ControlPanelProps) {

  const handleStart = () => {
    // First ensure visualizer is enabled, then start simulation
    if (!algorithmInspector.showDataStructures) {
      onToggleDataStructures(true);
    }
    onStart();
  };

  const handleReset = () => {
    onPause(); // Stop simulation first
    onReset();
  };

  return (
    <div className="space-y-6">
      {/* Main Control Panel */}
      <Card className="p-6 bg-card border-border">
        <div className="space-y-6">
          {/* Header */}
          <div>
            <h2 className="text-2xl font-bold text-gradient mb-2">
              Control Panel
            </h2>
            <p className="text-sm text-muted-foreground">
              Configure and control the garbage collection simulation
            </p>
          </div>

          {/* Primary Actions */}
          <div className="space-y-3">
            <Button
              onClick={onGenerateRoute}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
              size="lg"
              disabled={isRunning}
            >
              <Zap className="mr-2 h-5 w-5" />
              Generate Optimized Routes
            </Button>

            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={isRunning ? onPause : handleStart} 
                variant={isRunning ? 'destructive' : 'default'}
                className="w-full"
                disabled={!numberOfTrucks}
              >
                {isRunning ? (
                  <>
                    <Pause className="mr-2 h-4 w-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="mr-2 h-4 w-4" />
                    Start Simulation
                  </>
                )}
              </Button>

              <Button onClick={handleReset} variant="outline" className="w-full"> {/* Changed to handleReset */}
                <RotateCw className="mr-2 h-4 w-4" />
                Reset
              </Button>
            </div>

            {/* Simulation Status */}
            <div className={`p-2 rounded text-center text-sm font-medium ${
              isRunning 
                ? 'bg-green-500/20 text-green-600 border border-green-500/30' 
                : 'bg-gray-500/20 text-gray-600 border border-gray-500/30'
            }`}>
              {isRunning ? '🚀 Simulation Running' : '⏸️ Simulation Paused'}
            </div>
          </div>

          {/* Bin Management */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Bin Management</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={onAddBin}
                variant="outline"
                size="sm"
                disabled={isRunning}
                className="w-full"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Bin
              </Button>
              <Button
                onClick={onDeleteBin}
                variant="outline"
                size="sm"
                disabled={isRunning}
                className="w-full"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Bin
              </Button>
            </div>
          </div>

          {/* Algorithm Selection */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Algorithm Type</Label>
            <div className="grid grid-cols-2 gap-2">
              {(['MST', 'TSP_APPROX', 'NEAREST_NEIGHBOR', 'TWO_OPT', 'DIJKSTRA'] as AlgorithmType[]).map(
                (type) => (
                  <Button
                    key={type}
                    onClick={() => onAlgorithmChange(type)}
                    variant={algorithmType === type ? 'default' : 'outline'}
                    size="sm"
                    className="text-xs"
                    disabled={isRunning}
                  >
                    {type.replace(/_/g, ' ')}
                  </Button>
                )
              )}
            </div>
          </div>

          {/* Number of Trucks */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold flex items-center gap-2">
                <Truck className="h-4 w-4" />
                Number of Trucks
              </Label>
              <span className="text-lg font-bold text-primary">
                {numberOfTrucks}
              </span>
            </div>
            <Slider
              value={[numberOfTrucks]}
              onValueChange={(value) => onTruckCountChange(value[0])}
              min={1}
              max={100}
              step={1}
              disabled={isRunning}
              className="w-full"
            />
          </div>

          {/* Simulation Speed */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Simulation Speed</Label>
              <span className="text-sm text-muted-foreground">
                {simulationSpeed}x
              </span>
            </div>
            <Slider
              value={[simulationSpeed]}
              onValueChange={(value) => onSpeedChange(value[0])}
              min={1}
              max={10}
              step={1}
              className="w-full"
            />
          </div>

          {/* Visualization Options */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Visualization</Label>
            
            {/* Data Structure Visualizer Toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 text-purple-500" />
                <div>
                  <Label htmlFor="show-visualizer" className="cursor-pointer font-semibold">
                    Algorithm Visualizer
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {algorithmInspector.showDataStructures 
                      ? 'Visualizer enabled - Shows live data' 
                      : 'Enable to see algorithm execution'
                    }
                  </p>
                </div>
              </div>
              <Switch
                id="show-visualizer"
                checked={algorithmInspector.showDataStructures}
                onCheckedChange={onToggleDataStructures}
              />
            </div>

            {/* MST Toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-success" />
                <Label htmlFor="show-mst" className="cursor-pointer">
                  Show MST Edges
                </Label>
              </div>
              <Switch
                id="show-mst"
                checked={showMST}
                onCheckedChange={onToggleMST}
              />
            </div>
          </div>

          {/* Info Box */}
          <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
            <p className="text-xs text-foreground/80 leading-relaxed">
              <strong className="text-primary">Tip:</strong> {isRunning 
                ? 'Simulation is active. Watch the Algorithm Visualizer for live data!' 
                : 'Click "Start Simulation" to see the Algorithm Visualizer in action!'
              }
            </p>
          </div>
        </div>
      </Card>

      {/* Algorithm Inspector Panel */}
      <Card className="p-6 bg-card border-border">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-purple-500" />
              <h3 className="text-lg font-bold text-gradient">Algorithm Inspector</h3>
            </div>
            <div className="flex items-center gap-2">
              {isRunning && (
                <div className="text-xs bg-green-500/20 text-green-600 px-2 py-1 rounded-full animate-pulse">
                  LIVE
                </div>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => onToggleDataStructures(!algorithmInspector.showDataStructures)}
                className="h-8 px-2"
              >
                {algorithmInspector.showDataStructures ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Visualizer Status */}
          {!algorithmInspector.showDataStructures && (
            <div className="p-3 bg-yellow-500/20 border border-yellow-500/30 rounded text-center">
              <p className="text-sm text-yellow-700">
                Algorithm Visualizer is disabled. Enable it to see live data structures.
              </p>
            </div>
          )}

          {/* Current Stage */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Stage</span>
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                {algorithmInspector.currentStage}
              </span>
            </div>
            
            {/* Current Step */}
            <div className="text-sm font-medium text-foreground">
              → {algorithmInspector.currentStep}
            </div>

            {/* Cost Display */}
            {algorithmInspector.totalCost > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Total Cost:</span>
                <span className="font-bold text-green-600">
                  {algorithmInspector.totalCost.toFixed(2)} km
                </span>
              </div>
            )}
          </div>

          {/* Algorithm Details */}
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {algorithmInspector.details.map((detail, index) => (
              <div key={index} className="text-xs text-muted-foreground border-l-2 border-purple-300 pl-2">
                {detail}
              </div>
            ))}
          </div>

          {/* Data Structures (Toggleable) */}
          {algorithmInspector.showDataStructures && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Code className="h-4 w-4 text-orange-500" />
                <span className="text-sm font-medium">Data Structures</span>
                {isRunning && (
                  <span className="text-xs bg-green-500/20 text-green-600 px-2 py-1 rounded-full animate-pulse">
                    UPDATING
                  </span>
                )}
              </div>
              
              <div className="space-y-2 max-h-40 overflow-y-auto text-xs bg-muted/30 p-3 rounded border">
                {Object.entries(algorithmInspector.dataStructures).map(([key, value]) => (
                  <div key={key} className="mb-2 last:mb-0">
                    <div className="font-mono font-semibold text-purple-600 mb-1">
                      {key}:
                    </div>
                    <pre className="text-xs whitespace-pre-wrap bg-background/50 p-2 rounded border">
                      {JSON.stringify(value, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Algorithm Info */}
          <div className="p-3 rounded-lg bg-purple-50 border border-purple-200">
            <p className="text-xs text-purple-800 leading-relaxed">
              <strong>🧠 Live Algorithm Tracking</strong><br/>
              {isRunning 
                ? 'Watching real-time algorithm execution with complete data structure visibility.'
                : 'Start simulation to see algorithm execution with complete data structure visibility.'
              }
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}