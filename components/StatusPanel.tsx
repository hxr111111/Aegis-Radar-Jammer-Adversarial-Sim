import React from 'react';
import { SimState, Radar, Jammer } from '../types';
import { Activity, Signal, Zap, Radio, Crosshair, MapPin } from 'lucide-react';
import { getDistance } from '../utils/physics';

interface Props {
  state: SimState;
  onUpdateRadarPos: (id: string, x: number, y: number) => void;
  onUpdateJammerPos: (id: string, x: number, y: number) => void;
}

const StatusPanel: React.FC<Props> = ({ state, onUpdateRadarPos, onUpdateJammerPos }) => {
  return (
    <div className="w-80 bg-slate-900/90 border-l border-slate-700 flex flex-col backdrop-blur-md">
      
      {/* Entity Status */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        
        {/* Radar Group */}
        <div>
          <h3 className="text-xs font-bold text-radar uppercase mb-2 flex items-center gap-2">
            <Radio size={12} /> RED FORCE (RADAR)
          </h3>
          <div className="space-y-2">
            {state.radars.map(radar => (
              <div key={radar.id} className="bg-slate-800 p-2 rounded text-xs border border-slate-700">
                <div className="flex justify-between mb-2">
                  <span className="font-bold text-white">{radar.id}</span>
                  <span className={`${radar.detectedTargets.length > 0 ? 'text-green-400' : 'text-slate-500'}`}>
                    {radar.detectedTargets.length > 0 ? 'TRACKING' : 'SEARCHING'}
                  </span>
                </div>
                
                {/* Position Inputs */}
                <div className="flex items-center gap-2 mb-2 bg-slate-900/50 p-1 rounded">
                    <MapPin size={10} className="text-slate-500" />
                    <div className="flex gap-1 items-center">
                        <label className="text-slate-500 text-[10px]">X</label>
                        <input 
                            type="number" 
                            className="bg-slate-700 text-white w-14 px-1 rounded border border-slate-600 focus:border-radar outline-none"
                            value={Math.round(radar.position.x)}
                            onChange={(e) => onUpdateRadarPos(radar.id, parseFloat(e.target.value) || 0, radar.position.y)}
                        />
                    </div>
                    <div className="flex gap-1 items-center">
                        <label className="text-slate-500 text-[10px]">Y</label>
                        <input 
                            type="number" 
                            className="bg-slate-700 text-white w-14 px-1 rounded border border-slate-600 focus:border-radar outline-none"
                            value={Math.round(radar.position.y)}
                            onChange={(e) => onUpdateRadarPos(radar.id, radar.position.x, parseFloat(e.target.value) || 0)}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-slate-400">
                  <div>Azimuth: {radar.angle.toFixed(0)}°</div>
                  <div>Targets: {radar.detectedTargets.length}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Jammer Group */}
        <div>
          <h3 className="text-xs font-bold text-jammer uppercase mb-2 flex items-center gap-2">
            <Zap size={12} /> BLUE FORCE (JAMMERS)
          </h3>
          <div className="space-y-2">
            {state.jammers.map(jammer => {
               // Calculate live telemetry for the UI
               const targetRadar = state.radars.find(r => r.id === jammer.targetRadarId);
               const dist = targetRadar ? getDistance(jammer.position, targetRadar.position) : 0;

               return (
                <div key={jammer.id} className="bg-slate-800 p-2 rounded text-xs border border-slate-700">
                  <div className="flex justify-between mb-2">
                    <span className="font-bold text-white">{jammer.id}</span>
                    <span className="text-blue-400">{jammer.status.toUpperCase()}</span>
                  </div>

                   {/* Position Inputs */}
                   <div className="flex items-center gap-2 mb-2 bg-slate-900/50 p-1 rounded">
                    <MapPin size={10} className="text-slate-500" />
                    <div className="flex gap-1 items-center">
                        <label className="text-slate-500 text-[10px]">X</label>
                        <input 
                            type="number" 
                            className={`bg-slate-700 text-white w-14 px-1 rounded border border-slate-600 outline-none ${state.isRunning ? 'opacity-50 cursor-not-allowed' : 'focus:border-jammer'}`}
                            value={Math.round(jammer.position.x)}
                            disabled={state.isRunning}
                            onChange={(e) => onUpdateJammerPos(jammer.id, parseFloat(e.target.value) || 0, jammer.position.y)}
                        />
                    </div>
                    <div className="flex gap-1 items-center">
                        <label className="text-slate-500 text-[10px]">Y</label>
                        <input 
                            type="number" 
                            className={`bg-slate-700 text-white w-14 px-1 rounded border border-slate-600 outline-none ${state.isRunning ? 'opacity-50 cursor-not-allowed' : 'focus:border-jammer'}`}
                            value={Math.round(jammer.position.y)}
                            disabled={state.isRunning}
                            onChange={(e) => onUpdateJammerPos(jammer.id, jammer.position.x, parseFloat(e.target.value) || 0)}
                        />
                    </div>
                </div>

                  <div className="flex items-center gap-1 text-slate-400 mb-1">
                     <Crosshair size={10} />
                     <span>Target: {jammer.targetRadarId || 'SEARCHING'}</span>
                  </div>
                  {targetRadar && (
                     <div className="w-full bg-slate-700 h-1 rounded overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-green-500 to-red-500 h-full" 
                          style={{ width: `${Math.min(100, (1000 - dist)/10)}%`}}
                        />
                     </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Logs Console */}
      <div className="h-1/3 border-t border-slate-700 flex flex-col">
        <div className="px-4 py-2 bg-slate-800/50 text-xs font-bold text-slate-400 uppercase flex items-center gap-2">
          <Activity size={12} /> Event Log
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1 font-mono text-[10px]">
          {state.logs.slice().reverse().map(log => (
            <div key={log.id} className="flex gap-2">
              <span className="text-slate-500">[{new Date(log.timestamp).toLocaleTimeString().split(' ')[0]}]</span>
              <span className={`
                ${log.type === 'ALERT' ? 'text-red-400' : ''}
                ${log.type === 'SUCCESS' ? 'text-green-400' : ''}
                ${log.type === 'INFO' ? 'text-blue-300' : ''}
                ${log.type === 'FAILURE' ? 'text-orange-400' : ''}
              `}>
                {log.message}
              </span>
            </div>
          ))}
          {state.logs.length === 0 && <span className="text-slate-600 italic">System Ready.</span>}
        </div>
      </div>
    </div>
  );
};

export default StatusPanel;