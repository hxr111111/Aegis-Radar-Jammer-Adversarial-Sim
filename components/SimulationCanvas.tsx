
import React, { useRef, useEffect, useState } from 'react';
import { SimState, ViewMode, Radar, Jammer } from '../types';
import { MAP_SIZE, SAFE_DISTANCE, COLOR_RADAR, COLOR_JAMMER, COLOR_GRID } from '../constants';
import { getDistance } from '../utils/physics';

interface Props {
  state: SimState;
  onTargetSelect?: (id: string) => void;
  onEntityMove?: (id: string, type: 'RADAR' | 'JAMMER', x: number, y: number) => void;
}

const SimulationCanvas: React.FC<Props> = ({ state, onTargetSelect, onEntityMove }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dragState, setDragState] = useState<{ id: string, type: 'RADAR' | 'JAMMER' } | null>(null);

  const getMousePos = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = MAP_SIZE / rect.width;
    const scaleY = MAP_SIZE / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (state.viewMode !== ViewMode.SANDBOX) return; // Only allow editing in Sandbox mode

    const { x, y } = getMousePos(e);
    const hitRadius = 30; // 30km logical radius for clicking

    // Check Radars
    const hitRadar = state.radars.find(r => 
      Math.sqrt(Math.pow(r.position.x - x, 2) + Math.pow(r.position.y - y, 2)) < hitRadius
    );
    if (hitRadar) {
      setDragState({ id: hitRadar.id, type: 'RADAR' });
      return;
    }

    // Check Jammers
    const hitJammer = state.jammers.find(j => 
      Math.sqrt(Math.pow(j.position.x - x, 2) + Math.pow(j.position.y - y, 2)) < hitRadius
    );
    if (hitJammer) {
      setDragState({ id: hitJammer.id, type: 'JAMMER' });
      return;
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragState || !onEntityMove) return;
    
    // Prevent dragging if simulation is running (optional, but safer for physics)
    // if (state.isRunning) return; 

    const { x, y } = getMousePos(e);
    // Clamp to map
    const clampedX = Math.max(0, Math.min(MAP_SIZE, x));
    const clampedY = Math.max(0, Math.min(MAP_SIZE, y));
    
    onEntityMove(dragState.id, dragState.type, clampedX, clampedY);
  };

  const handleMouseUp = () => {
    setDragState(null);
  };

  const drawGrid = (ctx: CanvasRenderingContext2D, width: number, height: number, scaleX: number, scaleY: number) => {
    ctx.strokeStyle = state.viewMode === ViewMode.RADAR ? '#064e3b' : COLOR_GRID;
    ctx.lineWidth = 1;
    const step = 100;

    ctx.beginPath();
    for (let x = 0; x <= MAP_SIZE; x += step) {
      ctx.moveTo(x * scaleX, 0);
      ctx.lineTo(x * scaleX, height);
    }
    for (let y = 0; y <= MAP_SIZE; y += step) {
      ctx.moveTo(0, y * scaleY);
      ctx.lineTo(width, y * scaleY);
    }
    ctx.stroke();

    // Draw Safe Zone (Objective)
    ctx.strokeStyle = state.viewMode === ViewMode.RADAR ? '#ef4444' : '#ffffff';
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.arc(width/2, height/2, SAFE_DISTANCE * scaleX, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  const drawRadar = (ctx: CanvasRenderingContext2D, radar: Radar, scaleX: number, scaleY: number) => {
    const cx = radar.position.x * scaleX;
    const cy = radar.position.y * scaleY;
    const isRadarView = state.viewMode === ViewMode.RADAR;
    const isDragging = dragState?.id === radar.id;

    // Draw Radar Body
    ctx.fillStyle = isRadarView ? '#10b981' : COLOR_RADAR;
    if (isDragging) ctx.fillStyle = '#fff'; // Highlight when dragging

    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();

    // Draw ID
    ctx.fillStyle = '#fff';
    ctx.font = '10px monospace';
    ctx.fillText(radar.id, cx + 10, cy - 10);

    // Draw Beam
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((radar.angle * Math.PI) / 180);
    
    ctx.fillStyle = isRadarView ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 59, 48, 0.2)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    const range = isRadarView ? 1000 * scaleX : radar.maxRange * scaleX; // PPI shows full sweep
    ctx.arc(0, 0, range, -radar.beamWidth * Math.PI / 360, radar.beamWidth * Math.PI / 360);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.restore();
  };

  const drawJammer = (ctx: CanvasRenderingContext2D, jammer: Jammer, scaleX: number, scaleY: number) => {
    // Logic: In RADAR view, only draw if detected!
    const isRadarView = state.viewMode === ViewMode.RADAR;
    const isEngaged = jammer.status === 'engaged';
    
    // Check if any radar has detected this jammer
    const isDetected = state.radars.some(r => r.detectedTargets.includes(jammer.id));

    if (isRadarView && !isDetected && !isEngaged) return;

    const cx = jammer.position.x * scaleX;
    const cy = jammer.position.y * scaleY;
    const isDragging = dragState?.id === jammer.id;

    // Detection Box (Level 2 requirement)
    if (isDetected && !isEngaged) {
      ctx.strokeStyle = '#00ff00';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 10, cy - 10, 20, 20);
    }

    if (isEngaged) {
      ctx.strokeStyle = '#ff0000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 10);
      ctx.lineTo(cx + 10, cy + 10);
      ctx.moveTo(cx + 10, cy - 10);
      ctx.lineTo(cx - 10, cy + 10);
      ctx.stroke();
    }

    // Draw Jammer Body (Triangle)
    ctx.save();
    ctx.translate(cx, cy);
    const angle = Math.atan2(jammer.velocity.y, jammer.velocity.x);
    ctx.rotate(angle);
    
    ctx.fillStyle = isEngaged 
      ? '#475569' // Gray if dead
      : (isRadarView ? '#ffffff' : COLOR_JAMMER);
    
    if (isDragging) ctx.fillStyle = '#fff';

    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-6, 6);
    ctx.lineTo(-6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Draw Info
    ctx.fillStyle = '#fff';
    ctx.font = '10px monospace';
    ctx.fillText(jammer.id, cx + 12, cy);
    if (isRadarView && isDetected && !isEngaged) {
       // Find detecting radar for distance calc
       const detectingRadar = state.radars.find(r => r.detectedTargets.includes(jammer.id));
       if (detectingRadar) {
         const dist = getDistance(detectingRadar.position, jammer.position).toFixed(0);
         ctx.fillStyle = '#00ff00';
         ctx.fillText(`R:${dist}km`, cx + 12, cy + 10);
       }
    }

    // Draw Jamming Beam (Visualized as a line to target)
    if (state.viewMode !== ViewMode.RADAR && jammer.targetRadarId && !isEngaged) {
      const targetRadar = state.radars.find(r => r.id === jammer.targetRadarId);
      if (targetRadar) {
        ctx.strokeStyle = 'rgba(0, 122, 255, 0.4)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(targetRadar.position.x * scaleX, targetRadar.position.y * scaleY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  };

  const drawHeatmap = (ctx: CanvasRenderingContext2D, width: number, height: number, scaleX: number, scaleY: number) => {
    // Only for Jammer View
    if (state.viewMode !== ViewMode.JAMMER) return;

    // Draw semi-transparent circles around radars representing threat levels
    state.radars.forEach(radar => {
      const cx = radar.position.x * scaleX;
      const cy = radar.position.y * scaleY;
      
      const gradient = ctx.createRadialGradient(cx, cy, 20 * scaleX, cx, cy, 400 * scaleX);
      gradient.addColorStop(0, 'rgba(255, 0, 0, 0.3)');   // High threat
      gradient.addColorStop(0.5, 'rgba(255, 255, 0, 0.1)'); // Medium
      gradient.addColorStop(1, 'rgba(0, 0, 255, 0)');     // Low
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx, cy, 400 * scaleX, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Responsiveness
    const parent = canvas.parentElement;
    if (parent) {
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    }

    const scaleX = canvas.width / MAP_SIZE;
    const scaleY = canvas.height / MAP_SIZE;

    // Clear
    ctx.fillStyle = state.viewMode === ViewMode.RADAR ? '#001a11' : '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Render Layers
    drawGrid(ctx, canvas.width, canvas.height, scaleX, scaleY);
    
    if (state.viewMode === ViewMode.JAMMER) {
      drawHeatmap(ctx, canvas.width, canvas.height, scaleX, scaleY);
    }

    // Draw Entities
    // In Radar view, Radars are static sensor points
    state.radars.forEach(radar => drawRadar(ctx, radar, scaleX, scaleY));
    state.jammers.forEach(jammer => drawJammer(ctx, jammer, scaleX, scaleY));

    // Radar View Effect (Scan line trail)
    if (state.viewMode === ViewMode.RADAR) {
       // Overlay generic scan line effect for aesthetics
       const centerX = canvas.width / 2;
       const centerY = canvas.height / 2;
       ctx.strokeStyle = 'rgba(0, 255, 0, 0.1)';
       ctx.beginPath();
       ctx.arc(centerX, centerY, MAP_SIZE * scaleX * 0.45, 0, Math.PI * 2);
       ctx.stroke();
    }

  }, [state, dragState]); // Add dragState to dependencies to re-render when dragging

  return (
    <canvas 
      ref={canvasRef} 
      className={`block w-full h-full ${state.viewMode === ViewMode.SANDBOX ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    />
  );
};

export default SimulationCanvas;
