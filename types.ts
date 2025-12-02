
export enum ViewMode {
  SANDBOX = 'SANDBOX', // God mode, 3D/Truth view
  RADAR = 'RADAR',     // PPI Scope, Green, only detections
  JAMMER = 'JAMMER'    // Threat Heatmap, Blue
}

export interface Position {
  x: number;
  y: number;
}

export interface Radar {
  id: string;
  position: Position;
  angle: number;       // Current beam angle in degrees
  beamWidth: number;   // Beam width in degrees
  maxRange: number;    // Display max range
  transmitPower: number; 
  frequency: number;   
  isScanning: boolean;
  rpm: number;         // Rotations per minute
  detectedTargets: string[]; // IDs of jammers currently detected
}

export interface Jammer {
  id: string;
  position: Position;
  velocity: { x: number; y: number }; // km/s (or pixels/tick)
  power: number;
  targetRadarId: string | null; // The radar this jammer is actively jamming
  status: 'flying' | 'detected' | 'engaged' | 'won';
  detectionTimer: number; // Time in seconds continuously detected
}

export interface LogEntry {
  id: string;
  timestamp: number;
  type: 'INFO' | 'ALERT' | 'SUCCESS' | 'FAILURE';
  message: string;
}

export interface SimState {
  time: number;
  radars: Radar[];
  jammers: Jammer[];
  logs: LogEntry[];
  isRunning: boolean;
  speedMultiplier: number;
  viewMode: ViewMode;
  victory: 'NONE' | 'RADAR' | 'JAMMER';
}
