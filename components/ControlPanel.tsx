import React from 'react';
import { Play, Pause, RotateCcw, Crosshair, Radio, ShieldAlert, Settings2 } from 'lucide-react';
import { ViewMode } from '../types';

interface Props {
  isRunning: boolean;
  speed: number;
  viewMode: ViewMode;
  radarCount: number;
  jammerCount: number;
  onTogglePlay: () => void;
  onReset: () => void;
  onSpeedChange: (val: number) => void;
  onChangeView: (mode: ViewMode) => void;
  onRadarCountChange: (count: number) => void;
  onJammerCountChange: (count: number) => void;
}

const ControlPanel: React.FC<Props> = ({ 
  isRunning, speed, viewMode, 
  radarCount, jammerCount,
  onTogglePlay, onReset, onSpeedChange, onChangeView,
  onRadarCountChange, onJammerCountChange
}) => {
  return (
    <div className="bg-slate-900/90 border-r border-slate-700 p-4 flex flex-col gap-6 text-sm w-64 backdrop-blur-md h-full overflow-y-auto">
      <div>
        <h1 className="text-xl font-bold text-white mb-1 tracking-wider">AEGIS <span className="text-radar">EW</span></h1>
        <p className="text-xs text-slate-400">Adversarial Simulation Env.</p>
      </div>

      {/* Playback */}
      <div className="space-y-3">
        <label className="text-xs font-bold text-slate-500 uppercase">Simulation Control</label>
        <div className="flex gap-2">
          <button 
            onClick={onTogglePlay}
            className={`flex-1 flex items-center justify-center gap-2 p-2 rounded transition-colors ${isRunning ? 'bg-amber-600 hover:bg-amber-500' : 'bg-green-600 hover:bg-green-500'}`}
          >
            {isRunning ? <><Pause size={16} /> PAUSE</> : <><Play size={16} /> START</>}
          </button>
          <button 
            onClick={onReset}
            className="p-2 bg-slate-700 hover:bg-slate-600 rounded text-white"
            title="Reset Simulation"
          >
            <RotateCcw size={16} />
          </button>
        </div>
        
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-slate-400">
            <span>Speed</span>
            <span>{speed}x</span>
          </div>
          <input 
            type="range" 
            min="0" max="5" step="0.5" 
            value={speed}
            onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
            className="w-full accent-blue-500 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>

      {/* Scenario Configuration */}
      <div className="space-y-3">
        <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
          <Settings2 size={12} /> Scenario Config
        </label>
        
        <div className="space-y-2">
          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Radars</span>
              <span className="text-radar font-mono">{radarCount}</span>
            </div>
            <input 
              type="range" 
              min="1" max="4" step="1" 
              value={radarCount}
              onChange={(e) => onRadarCountChange(parseInt(e.target.value))}
              disabled={isRunning}
              className={`w-full h-1 rounded-lg appearance-none cursor-pointer ${isRunning ? 'bg-slate-800 accent-slate-600' : 'bg-slate-700 accent-radar'}`}
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Jammers</span>
              <span className="text-jammer font-mono">{jammerCount}</span>
            </div>
            <input 
              type="range" 
              min="1" max="8" step="1" 
              value={jammerCount}
              onChange={(e) => onJammerCountChange(parseInt(e.target.value))}
              disabled={isRunning}
              className={`w-full h-1 rounded-lg appearance-none cursor-pointer ${isRunning ? 'bg-slate-800 accent-slate-600' : 'bg-slate-700 accent-jammer'}`}
            />
          </div>
          <p className="text-[10px] text-slate-500 italic">
            *Pause sim to adjust counts
          </p>
        </div>
      </div>

      {/* Views */}
      <div className="space-y-3">
        <label className="text-xs font-bold text-slate-500 uppercase">Sensors & Views</label>
        <div className="flex flex-col gap-2">
          <button 
            onClick={() => onChangeView(ViewMode.SANDBOX)}
            className={`flex items-center gap-3 p-2 rounded text-left transition-all ${viewMode === ViewMode.SANDBOX ? 'bg-slate-700 border-l-2 border-white' : 'hover:bg-slate-800 border-l-2 border-transparent'}`}
          >
            <Crosshair size={16} className="text-blue-400" />
            <div className="flex flex-col">
              <span className="font-semibold text-white">Sandbox 3D</span>
              <span className="text-[10px] text-slate-400">Ground Truth</span>
            </div>
          </button>

          <button 
            onClick={() => onChangeView(ViewMode.RADAR)}
            className={`flex items-center gap-3 p-2 rounded text-left transition-all ${viewMode === ViewMode.RADAR ? 'bg-slate-700 border-l-2 border-radar' : 'hover:bg-slate-800 border-l-2 border-transparent'}`}
          >
            <Radio size={16} className="text-radar" />
            <div className="flex flex-col">
              <span className="font-semibold text-white">Radar Scope</span>
              <span className="text-[10px] text-slate-400">Red Force View</span>
            </div>
          </button>

          <button 
            onClick={() => onChangeView(ViewMode.JAMMER)}
            className={`flex items-center gap-3 p-2 rounded text-left transition-all ${viewMode === ViewMode.JAMMER ? 'bg-slate-700 border-l-2 border-jammer' : 'hover:bg-slate-800 border-l-2 border-transparent'}`}
          >
            <ShieldAlert size={16} className="text-jammer" />
            <div className="flex flex-col">
              <span className="font-semibold text-white">Threat Map</span>
              <span className="text-[10px] text-slate-400">Blue Force Intelligence</span>
            </div>
          </button>
        </div>
      </div>

      <div className="mt-auto pt-4 border-t border-slate-700">
         <div className="text-[10px] text-slate-500">
            <div>PHYSICS ENGINE: ACTIVE</div>
            <div>AI DECISION: NEAREST THREAT</div>
         </div>
      </div>
    </div>
  );
};

export default ControlPanel;