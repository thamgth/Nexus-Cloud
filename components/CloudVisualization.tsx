import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { Resource, D3Node, D3Link, Category } from '../types';
import { CATEGORY_COLORS } from '../constants';

interface CloudVisualizationProps {
  resources: Resource[];
  type: 'my' | 'ai';
  onNodeClick: (resource: Resource) => void;
  t: Record<string, string>;
}

const CloudVisualization: React.FC<CloudVisualizationProps> = ({ resources, type, onNodeClick, t }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // Fix: Initialize useRef with null to fix "Expected 1 arguments, but got 0" error.
  const animationFrameId = useRef<number | null>(null);

  // Particle animation effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let particles: any[] = [];
    const particleCount = 150;

    const resizeCanvas = () => {
      const container = canvas.parentElement;
      if (!container) return;
      canvas.width = container.offsetWidth;
      canvas.height = container.offsetHeight;
      particles = [];
      for (let i = 0; i < particleCount; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          radius: Math.random() * 1.5 + 0.5,
          vx: Math.random() * 0.4 - 0.2,
          vy: Math.random() * 0.4 - 0.2,
          alpha: Math.random() * 0.5 + 0.1,
        });
      }
    };
    
    resizeCanvas();

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x + p.radius < 0) p.x = canvas.width + p.radius;
        if (p.x - p.radius > canvas.width) p.x = -p.radius;
        if (p.y + p.radius < 0) p.y = canvas.height + p.radius;
        if (p.y - p.radius > canvas.height) p.y = -p.radius;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200, 200, 200, ${p.alpha})`;
        ctx.fill();
      });
      animationFrameId.current = requestAnimationFrame(animate);
    };

    animate();
    window.addEventListener('resize', resizeCanvas);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, []);

  // D3 force simulation effect
  useEffect(() => {
    if (!svgRef.current || resources.length === 0) {
        if(svgRef.current) d3.select(svgRef.current).selectAll("*").remove();
        return;
    }

    const container = svgRef.current.parentElement;
    if (!container) return;
    
    d3.select(svgRef.current).selectAll("*").remove();

    const width = container.clientWidth;
    const height = container.clientHeight;

    const svg = d3.select(svgRef.current)
      .attr("width", width)
      .attr("height", height)
      .attr("viewBox", `0 0 ${width} ${height}`);
    
    const defs = svg.append("defs");
    const filter = defs.append("filter")
      .attr("id", "glow");
    filter.append("feGaussianBlur")
      .attr("stdDeviation", "3.5")
      .attr("result", "coloredBlur");
    const feMerge = filter.append("feMerge");
    feMerge.append("feMergeNode").attr("in", "coloredBlur");
    feMerge.append("feMergeNode").attr("in", "SourceGraphic");

    const nodes: D3Node[] = JSON.parse(JSON.stringify(resources));

    const radiusScale = d3.scaleSqrt()
      .domain([
        d3.min(nodes, d => type === 'my' ? d.connections.length : (d.relevance ?? 80)) ?? 0,
        d3.max(nodes, d => type === 'my' ? d.connections.length : (d.relevance ?? 100)) ?? 1
      ])
      .range(type === 'my' ? [20, 50] : [15, 45]);

    const links: D3Link[] = [];
    if (type === 'my') {
      const nodeMap = new Map(nodes.map(n => [n.id, n]));
      resources.forEach(resource => {
        resource.connections?.forEach(conn => {
          if (nodeMap.has(resource.id) && nodeMap.has(conn.targetId)) {
            links.push({
              source: resource.id,
              target: conn.targetId,
              reason: conn.reason
            });
          }
        });
      });
    }

    const categoryCenters: Record<Category, { x: number; y: number }> = {
      AI: { x: width * 0.25, y: height * 0.3 },
      Robotics: { x: width * 0.75, y: height * 0.3 },
      Quantum: { x: width * 0.25, y: height * 0.7 },
      Medicine: { x: width * 0.75, y: height * 0.7 },
      Engineering: { x: width * 0.5, y: height * 0.5 },
      General: { x: width * 0.5, y: height * 0.8 },
    };

    const simulation = d3.forceSimulation<D3Node>(nodes)
      .force("charge", d3.forceManyBody().strength(-100))
      .force("x", d3.forceX<D3Node>(d => categoryCenters[d.category]?.x ?? width / 2).strength(0.15))
      .force("y", d3.forceY<D3Node>(d => categoryCenters[d.category]?.y ?? height / 2).strength(0.15))
      .force("collision", d3.forceCollide<D3Node>().radius(d => radiusScale(type === 'my' ? d.connections.length : (d.relevance ?? 80)) + 5))
      .force("link", d3.forceLink<D3Node, D3Link>(links).id(d => d.id).distance(150).strength(0.7));

    const link = svg.append("g")
      .attr("stroke", "#cccccc")
      .attr("stroke-opacity", 0.8)
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke-width", 1.5);

    const node = svg.append("g")
      .selectAll("g")
      .data(nodes)
      .join("g")
      .style("cursor", "pointer")
      .on("click", (event, d) => onNodeClick(d))
      .call(drag(simulation));

    const getNodeRadius = (d: D3Node) => {
        if (type === 'my') {
            return radiusScale(d.connections.length);
        }
        return radiusScale(d.relevance ?? 80);
    }
    
    node.append("circle")
      .attr("r", getNodeRadius)
      .attr("fill", d => CATEGORY_COLORS[d.category]?.hex || '#9ca3af')
      .attr("stroke", d => d.fromAI ? "#f59e0b" : "#cccccc")
      .attr("stroke-width", 2)
      .style("filter", "url(#glow)");
    
    node.append("text")
      .text(d => d.title)
      .attr("fill", "#374151") // Dark text for white background
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "central")
      .style("font-size", d => `${Math.max(8, getNodeRadius(d) / 3.5)}px`)
      .style("font-weight", "600")
      .style("pointer-events", "none")
      .each(function(d) { // Word wrapping logic
        const text = d3.select(this);
        const words = d.title.split(/\s+/).reverse();
        let word;
        let line: string[] = [];
        let lineNumber = 0;
        const lineHeight = 1.1; // ems
        const y = text.attr("y") || 0;
        const dy = 0;
        let tspan = text.text(null).append("tspan").attr("x", 0).attr("y", y).attr("dy", dy + "em");
        const maxChars = Math.floor(getNodeRadius(d) * 2 / (getNodeRadius(d) / 5) * 1.5);

        while (word = words.pop()) {
          line.push(word);
          tspan.text(line.join(" "));
          if (tspan.node()!.getComputedTextLength() > getNodeRadius(d) * 1.8 || line.join(" ").length > maxChars) {
            line.pop();
            tspan.text(line.join(" "));
            line = [word];
            tspan = text.append("tspan").attr("x", 0).attr("y", y).attr("dy", ++lineNumber * lineHeight + "em").text(word);
          }
        }
        const numLines = text.selectAll('tspan').size();
        text.selectAll('tspan').attr('y', `-${(numLines - 1) * 0.55}em`);
      });

    node.append("title")
      .text(d => `${d.title}\nCategory: ${d.category}\n\n${d.description}`);

    const legendData = Object.entries(CATEGORY_COLORS);
    const legend = svg.append("g")
        .attr("class", "legend")
        .attr("transform", `translate(${width - 150}, ${height - 20 - (legendData.length * 22)})`);
    
    legendData.forEach(([category, colorInfo], index) => {
        const legendItem = legend.append("g")
            .attr("transform", `translate(0, ${index * 22})`);
        
        legendItem.append("rect")
            .attr("width", 16)
            .attr("height", 16)
            .attr("rx", 4)
            .attr("ry", 4)
            .attr("fill", colorInfo.hex);
        
        legendItem.append("text")
            .attr("x", 24)
            .attr("y", 13)
            .text(t[category.toLowerCase() as keyof typeof t] || category)
            .attr("fill", "#374151")
            .style("font-size", "14px")
            .style("font-weight", "500");
    });


    simulation.on("tick", () => {
      link
        .attr("x1", d => (d.source as D3Node).x!)
        .attr("y1", d => (d.source as D3Node).y!)
        .attr("x2", d => (d.target as D3Node).x!)
        .attr("y2", d => (d.target as D3Node).y!);
      node.attr("transform", d => `translate(${d.x},${d.y})`);
    });

    return () => {
      simulation.stop();
    };
  }, [resources, type, onNodeClick, t]);

  const drag = (simulation: d3.Simulation<D3Node, undefined>) => {
    function dragstarted(event: any, d: D3Node) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }
    function dragged(event: any, d: D3Node) {
      d.fx = event.x;
      d.fy = event.y;
    }
    function dragended(event: any, d: D3Node) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }
    return d3.drag<SVGGElement, D3Node>()
      .on("start", dragstarted)
      .on("drag", dragged)
      .on("end", dragended);
  };

  return (
    <div className="w-full h-full relative">
      <canvas ref={canvasRef} className="absolute top-0 left-0 w-full h-full z-0" />
      <svg ref={svgRef} className="absolute top-0 left-0 w-full h-full z-10"></svg>
    </div>
  );
};

export default CloudVisualization;
