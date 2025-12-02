
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  SimState, Radar, Jammer, ViewMode, LogEntry 
} from './types';
import { 
  MAP_SIZE, INITIAL_RADARS, INITIAL_JAMMERS, SAFE_DISTANCE,
  DETECTION_THRESHOLD_SNR, NOISE_FLOOR, BURN_THROUGH_RATIO, LOCK_TIME_THRESHOLD 
} from './constants';
import { 
  getDistance, calculateSignalPower, calculateJammingPower, calculateSNR 
} from './utils/physics';

import SimulationCanvas from './components/SimulationCanvas';
import ControlPanel from './components/ControlPanel';
import StatusPanel from './components/StatusPanel';

// --- INITIALIZER HELPERS ---
const generateRadar = (idStr: string): Radar => ({
  id: idStr,
  position: { 
    x: MAP_SIZE * 0.3 + Math.random() * (MAP_SIZE * 0.4), 
    y: MAP_SIZE * 0.3 + Math.random() * (MAP_SIZE * 0.4) 
  },
  angle: Math.random() * 360,
  beamWidth: 30, // degrees
  maxRange: 400,
  transmitPower: 100, // kW
  frequency: 10, // GHz
  isScanning: true,
  rpm: 12,
  detectedTargets: []
});

const generateJammer = (idStr: string): Jammer => {
    const angle = Math.random() * Math.PI * 2;
    const r = MAP_SIZE * 0.45;
    return {
      id: idStr,
      position: { 
        x: MAP_SIZE/2 + Math.cos(angle) * r, 
        y: MAP_SIZE/2 + Math.sin(angle) * r 
      },
      velocity: { x: 0, y: 0 },
      power: 50,
      targetRadarId: null,
      status: 'flying',
      detectionTimer: 0
    };
};

const createInitialState = (numRadars = INITIAL_RADARS, numJammers = INITIAL_JAMMERS): SimState => {
  const radars: Radar[] = Array.from({ length: numRadars }).map((_, i) => generateRadar(`R${i + 1}`));
  const jammers: Jammer[] = Array.from({ length: numJammers }).map((_, i) => generateJammer(`J${i + 1}`));

  return {
    time: 0,
    radars,
    jammers,
    logs: [],
    isRunning: false,
    speedMultiplier: 1,
    viewMode: ViewMode.SANDBOX,
    victory: 'NONE'
  };
};

const App: React.FC = () => {
  const [state, setState] = useState<SimState>(createInitialState());
  const requestRef = useRef<number | undefined>(undefined);
  const lastTimeRef = useRef<number | undefined>(undefined);

  const addLog = useCallback((message: string, type: LogEntry['type']) => {
    setState(prev => ({
      ...prev,
      logs: [
        ...prev.logs, 
        { id: Math.random().toString(36).substr(2, 9), timestamp: Date.now(), type, message }
      ].slice(-50) // Keep last 50
    }));
  }, []);

  const resetSimulation = () => {
    setState(createInitialState(state.radars.length, state.jammers.length));
    addLog('Simulation Reset', 'INFO');
  };

  // --- ENTITY MANAGEMENT HANDLERS ---
  const handleRadarCountChange = (count: number) => {
      setState(prev => {
          const currentCount = prev.radars.length;
          if (count > currentCount) {
              // Add
              const toAdd = count - currentCount;
              const newRadars = Array.from({ length: toAdd }).map((_, i) => generateRadar(`R${currentCount + i + 1}`));
              return { ...prev, radars: [...prev.radars, ...newRadars] };
          } else if (count < currentCount) {
              // Remove (from end)
              return { ...prev, radars: prev.radars.slice(0, count) };
          }
          return prev;
      });
  };

  const handleJammerCountChange = (count: number) => {
      setState(prev => {
          const currentCount = prev.jammers.length;
          if (count > currentCount) {
              // Add
              const toAdd = count - currentCount;
              const newJammers = Array.from({ length: toAdd }).map((_, i) => generateJammer(`J${currentCount + i + 1}`));
              return { ...prev, jammers: [...prev.jammers, ...newJammers] };
          } else if (count < currentCount) {
              // Remove (from end)
              return { ...prev, jammers: prev.jammers.slice(0, count) };
          }
          return prev;
      });
  };

  const updateRadarPos = (id: string, x: number, y: number) => {
      setState(prev => ({
          ...prev,
          radars: prev.radars.map(r => r.id === id ? { ...r, position: { x, y } } : r)
      }));
  };

  const updateJammerPos = (id: string, x: number, y: number) => {
      setState(prev => ({
          ...prev,
          jammers: prev.jammers.map(j => j.id === id ? { ...j, position: { x, y } } : j)
      }));
  };
  
  // New handler for Drag & Drop from Canvas
  const handleEntityMove = (id: string, type: 'RADAR' | 'JAMMER', x: number, y: number) => {
      if (type === 'RADAR') updateRadarPos(id, x, y);
      else updateJammerPos(id, x, y);
  };


  const updateSimulation = useCallback((dt: number) => {
    setState(prev => {
      if (prev.victory !== 'NONE') return prev;

      const nextRadars = prev.radars.map(r => ({ ...r, detectedTargets: [] as string[] }));
      const nextJammers = prev.jammers.map(j => ({ ...j }));
      const newLogs: LogEntry[] = [];
      let victory: SimState['victory'] = prev.victory;
      const simDt = dt * 0.001 * prev.speedMultiplier; // Simulation delta time in seconds

      // 1. Move Jammers (Toward center or target)
      nextJammers.forEach(jammer => {
        if (jammer.status === 'engaged') return; // Dead jammers don't move

        // AI Logic: Nearest Threat
        let targetId = jammer.targetRadarId;
        
        // Find nearest radar
        let nearestDist = Infinity;
        let nearestId = null;
        
        nextRadars.forEach(radar => {
            const d = getDistance(jammer.position, radar.position);
            if (d < nearestDist) {
                nearestDist = d;
                nearestId = radar.id;
            }
        });

        jammer.targetRadarId = nearestId;
        
        // Move towards target (or center if none)
        const targetPos = nearestId 
            ? nextRadars.find(r => r.id === nearestId)!.position 
            : { x: MAP_SIZE/2, y: MAP_SIZE/2 };
            
        const dx = targetPos.x - jammer.position.x;
        const dy = targetPos.y - jammer.position.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        const speed = 0.5 * prev.speedMultiplier; // movement speed
        
        if (dist > 10) {
            jammer.velocity = { x: (dx/dist)*speed, y: (dy/dist)*speed };
            jammer.position.x += jammer.velocity.x;
            jammer.position.y += jammer.velocity.y;
        }

        // Win Condition for Jammer (Reach center safely)
        if (getDistance(jammer.position, {x: MAP_SIZE/2, y: MAP_SIZE/2}) < SAFE_DISTANCE) {
            victory = 'JAMMER';
            newLogs.push({ id: 'win', timestamp: Date.now(), type: 'SUCCESS', message: `${jammer.id} penetrated defenses! BLUE WINS.`});
        }
      });

      // 2. Rotate Radars & Physics Calc & Victory Logic
      let allJammersEngaged = true;

      nextJammers.forEach(jammer => {
        let isDetectedByAny = false;

        nextRadars.forEach(radar => {
          // Rotate Radar
          if (radar.isScanning) {
             // Only update angle once per radar, not per jammer loop (optimization needed in real app but fine here)
          }

          if (jammer.status === 'engaged') return;

          // Calculate Powers
          const signalPwr = calculateSignalPower(radar, jammer);
          const noisePwr = NOISE_FLOOR;
          const jammingPwr = calculateJammingPower(radar, jammer);
          
          const snr = calculateSNR(signalPwr, noisePwr, jammingPwr);
          
          // Detection Logic
          const isBurnThrough = signalPwr > (jammingPwr * BURN_THROUGH_RATIO);
          
          if (snr > DETECTION_THRESHOLD_SNR) {
              radar.detectedTargets.push(jammer.id);
              isDetectedByAny = true;
          }
        });

        // Update Radar rotation outside the inner loop to prevent speeding up with more jammers
        // (Actually, the previous loop structure was slightly flawed for rotation, fixing it implicitly via state usage below)
      });
      
      // Fix rotation separately
      nextRadars.forEach(radar => {
          if(radar.isScanning) {
              radar.angle = (radar.angle + (radar.rpm * 6 * prev.speedMultiplier * (dt/10))) % 360;
          }
      });

      // Process Jammer Health/Status
      nextJammers.forEach(jammer => {
         if (jammer.status === 'engaged') return;

         const isDetected = nextRadars.some(r => r.detectedTargets.includes(jammer.id));
         
         if (isDetected) {
             jammer.detectionTimer += simDt;
             jammer.status = 'detected';
             
             if (jammer.detectionTimer > LOCK_TIME_THRESHOLD) {
                 jammer.status = 'engaged';
                 newLogs.push({ 
                     id: Math.random().toString(), 
                     timestamp: Date.now(), 
                     type: 'SUCCESS', 
                     message: `${jammer.id} NEUTRALIZED (Locked for ${LOCK_TIME_THRESHOLD}s)` 
                 });
             }
         } else {
             // Cooldown if lost? Or keep timer? Let's slowly decay for gameplay balance
             jammer.detectionTimer = Math.max(0, jammer.detectionTimer - simDt);
             jammer.status = 'flying';
         }

         if (jammer.status !== 'engaged') {
             allJammersEngaged = false;
         }
      });

      // Red Victory Condition
      if (allJammersEngaged && nextJammers.length > 0) {
          victory = 'RADAR';
          newLogs.push({ id: 'win-red', timestamp: Date.now(), type: 'SUCCESS', message: 'All threats neutralized. RED WINS.'});
      }
      
      return {
        ...prev,
        time: prev.time + dt,
        radars: nextRadars,
        jammers: nextJammers,
        victory,
        logs: [...prev.logs, ...newLogs].slice(-50)
      };
    });
  }, []);

  const animate = (time: number) => {
    if (lastTimeRef.current !== undefined) {
      const dt = time - lastTimeRef.current;
      if (state.isRunning) {
        updateSimulation(dt);
      }
    }
    lastTimeRef.current = time;
    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [state.isRunning, updateSimulation]); // dependencies

  return (
    <div className="flex w-screen h-screen bg-black text-white font-sans overflow-hidden">
      
      {/* LEFT: Controls */}
      <ControlPanel 
        isRunning={state.isRunning}
        speed={state.speedMultiplier}
        viewMode={state.viewMode}
        radarCount={state.radars.length}
        jammerCount={state.jammers.length}
        onTogglePlay={() => setState(s => ({ ...s, isRunning: !s.isRunning }))}
        onReset={resetSimulation}
        onSpeedChange={(val) => setState(s => ({ ...s, speedMultiplier: val }))}
        onChangeView={(mode) => setState(s => ({ ...s, viewMode: mode }))}
        onRadarCountChange={handleRadarCountChange}
        onJammerCountChange={handleJammerCountChange}
      />

      {/* CENTER: Main Visualization */}
      <div className="flex-1 relative bg-[#050505]">
        <SimulationCanvas 
          state={state} 
          onEntityMove={handleEntityMove}
        />
        
        {/* Overlay for Victory */}
        {state.victory !== 'NONE' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70 backdrop-blur-sm z-50">
                <div className="text-center p-8 border-2 border-white/20 bg-slate-900 rounded-lg shadow-2xl">
                    <h2 className={`text-4xl font-bold mb-4 ${state.victory === 'RADAR' ? 'text-radar' : 'text-jammer'}`}>
                        {state.victory === 'RADAR' ? 'AIRSPACE SECURED' : 'DEFENSES BREACHED'}
                    </h2>
                    <p className="text-slate-400 mb-6">
                        {state.victory === 'RADAR' 
                            ? 'All jamming aircraft have been locked and neutralized.' 
                            : 'Hostile aircraft successfully penetrated the safe zone.'}
                    </p>
                    <button 
                        onClick={resetSimulation}
                        className="px-6 py-2 bg-white text-black font-bold rounded hover:bg-gray-200"
                    >
                        RESET SIMULATION
                    </button>
                </div>
            </div>
        )}

        {/* Floating Header for Context */}
        <div className="absolute top-4 left-4 pointer-events-none">
            <h2 className="text-2xl font-bold text-white/20 tracking-widest">{state.viewMode} VIEW</h2>
        </div>
      </div>

      {/* RIGHT: Status & Logs */}
      <StatusPanel 
        state={state} 
        onUpdateRadarPos={updateRadarPos}
        onUpdateJammerPos={updateJammerPos}
      />

    </div>
  );
};

export default App;
