import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import * as d3 from 'd3';

interface GraphVisualProps {
  nodes: number[]; // indices 0..n-1
  edges: Array<{ from: number; to: number; weight: number }>;
  activeEdge: { from: number; to: number } | null;
  mstEdges: Array<{ from: number; to: number; weight: number }>;
  visitedNodes: Set<number>;
  currentNode: number | null;
  labels?: Record<number, string>;
}

export const GraphVisual: React.FC<GraphVisualProps> = ({
  nodes,
  edges,
  activeEdge,
  mstEdges,
  visitedNodes,
  currentNode,
  labels,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || nodes.length === 0) return;

    const width = 400;
    const height = 300;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Create force simulation with proper typing
    const nodeData = nodes.map(id => ({ id, x: width / 2, y: height / 2 }));
    const linkData = edges.map(e => ({ 
      source: e.from, 
      target: e.to, 
      weight: e.weight 
    }));

    const simulation = d3.forceSimulation(nodeData)
      .force('link', d3.forceLink(linkData)
        .id((d: any) => d.id)
        .distance(100) // Increased distance for better spacing
      )
      .force('charge', d3.forceManyBody().strength(-400)) // Increased repulsion
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(30)); // Increased collision radius

    // Create container for links
    const link = svg.append('g')
      .attr('class', 'links')
      .selectAll('line')
      .data(linkData)
      .enter()
      .append('line')
      .attr('stroke', (d) => {
        const sourceId = typeof d.source === 'object' ? d.source.id : d.source;
        const targetId = typeof d.target === 'object' ? d.target.id : d.target;
        
        // Check if this edge is active
        const isActive = activeEdge && 
          ((activeEdge.from === sourceId && activeEdge.to === targetId) ||
           (activeEdge.from === targetId && activeEdge.to === sourceId));
        
        // Check if this edge is in MST
        const isMST = mstEdges.some(e => 
          (e.from === sourceId && e.to === targetId) || 
          (e.from === targetId && e.to === sourceId)
        );
        
        if (isActive) return '#3b82f6'; // blue - active
        if (isMST) return '#22c55e'; // green - MST
        return '#e5e7eb'; // light gray - regular edge
      })
      .attr('stroke-width', (d) => {
        const sourceId = typeof d.source === 'object' ? d.source.id : d.source;
        const targetId = typeof d.target === 'object' ? d.target.id : d.target;
        
        const isActive = activeEdge && 
          ((activeEdge.from === sourceId && activeEdge.to === targetId) ||
           (activeEdge.from === targetId && activeEdge.to === sourceId));
        
        const isMST = mstEdges.some(e => 
          (e.from === sourceId && e.to === targetId) || 
          (e.from === targetId && e.to === sourceId)
        );
        
        if (isActive) return 3;
        if (isMST) return 2;
        return 1;
      })
      .attr('stroke-opacity', 0.7);

    // Create container for nodes
    const node = svg.append('g')
      .attr('class', 'nodes')
      .selectAll('g')
      .data(nodeData)
      .enter()
      .append('g')
      .call(d3.drag<SVGGElement, any>()
        .on('start', (event, d) => {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on('drag', (event, d) => {
          d.fx = event.x;
          d.fy = event.y;
        })
        .on('end', (event, d) => {
          if (!event.active) simulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        })
      );

    // Add circles for nodes
    node.append('circle')
      .attr('r', 18) // Slightly larger for better visibility
      .attr('fill', (d: any) => {
        if (d.id === currentNode) return '#f59e0b'; // orange - current
        if (visitedNodes.has(d.id)) return '#3b82f6'; // blue - visited
        return '#9ca3af'; // gray - unvisited
      })
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2)
      .attr('cursor', 'pointer');

    // Add labels for nodes
    node.append('text')
      .text((d: any) => labels ? labels[d.id] ?? String(d.id) : String(d.id))
      .attr('text-anchor', 'middle')
      .attr('dy', '.35em')
      .attr('fill', '#ffffff')
      .attr('font-size', '9px') // Slightly smaller font
      .attr('font-weight', 'bold')
      .attr('pointer-events', 'none');

    // Add edge weight labels
    svg.append('g')
      .attr('class', 'edge-labels')
      .selectAll('text')
      .data(linkData)
      .enter()
      .append('text')
      .attr('font-size', '8px')
      .attr('fill', '#6b7280')
      .text((d: any) => {
        const weight = d.weight;
        return Number.isFinite(weight) ? weight.toFixed(1) : '?';
      });

    // Update positions on simulation tick
    simulation.on('tick', () => {
      // Update link positions
      link
        .attr('x1', (d: any) => {
          const source = typeof d.source === 'object' ? d.source : nodeData.find(n => n.id === d.source);
          return source?.x || width / 2;
        })
        .attr('y1', (d: any) => {
          const source = typeof d.source === 'object' ? d.source : nodeData.find(n => n.id === d.source);
          return source?.y || height / 2;
        })
        .attr('x2', (d: any) => {
          const target = typeof d.target === 'object' ? d.target : nodeData.find(n => n.id === d.target);
          return target?.x || width / 2;
        })
        .attr('y2', (d: any) => {
          const target = typeof d.target === 'object' ? d.target : nodeData.find(n => n.id === d.target);
          return target?.y || height / 2;
        });

      // Update node positions
      node.attr('transform', (d: any) => `translate(${d.x},${d.y})`);

      // Update edge label positions
      svg.selectAll('.edge-labels text')
        .attr('x', (d: any) => {
          const source = typeof d.source === 'object' ? d.source : nodeData.find(n => n.id === d.source);
          const target = typeof d.target === 'object' ? d.target : nodeData.find(n => n.id === d.target);
          return ((source?.x || 0) + (target?.x || 0)) / 2;
        })
        .attr('y', (d: any) => {
          const source = typeof d.source === 'object' ? d.source : nodeData.find(n => n.id === d.source);
          const target = typeof d.target === 'object' ? d.target : nodeData.find(n => n.id === d.target);
          return ((source?.y || 0) + (target?.y || 0)) / 2;
        });
    });

    // Stop simulation after it stabilizes to save resources
    setTimeout(() => {
      simulation.alphaTarget(0);
      simulation.alpha(0);
    }, 3000);

    return () => {
      simulation.stop();
    };
  }, [nodes, edges, activeEdge, mstEdges, visitedNodes, currentNode, labels]);

  return (
    <div className="p-4 bg-muted/30 rounded-lg border border-border">
      <h4 className="text-sm font-semibold text-foreground mb-3">Graph Visualization</h4>
      <svg 
        ref={svgRef} 
        width="100%" 
        height="300" 
        className="bg-card rounded border border-border"
      />
      <div className="flex flex-wrap gap-3 mt-3 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#f59e0b]" />
          <span className="text-muted-foreground">Current Node</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#3b82f6]" />
          <span className="text-muted-foreground">Visited Node</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#9ca3af]" />
          <span className="text-muted-foreground">Unvisited Node</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-1 bg-[#22c55e]" />
          <span className="text-muted-foreground">MST Edge</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-1 bg-[#3b82f6]" />
          <span className="text-muted-foreground">Active Edge</span>
        </div>
      </div>
    </div>
  );
};