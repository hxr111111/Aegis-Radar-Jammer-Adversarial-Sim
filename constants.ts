
export const MAP_SIZE = 1000; // Logical map units (km)
export const SAFE_DISTANCE = 150; // Distance jammers want to reach

// Physics Factors (Simplified for Visual Sim)
export const RADAR_CONSTANT = 50000000; // Scaling for 1/R^4
export const JAMMER_CONSTANT = 100000;  // Scaling for 1/R^2
export const NOISE_FLOOR = 5;
export const DETECTION_THRESHOLD_SNR = 10; // dB needed to detect
export const BURN_THROUGH_RATIO = 2.0; // Signal must be 2x Jamming to see through
export const LOCK_TIME_THRESHOLD = 3.0; // Seconds of continuous tracking to "Engage/Kill"

// Colors
export const COLOR_RADAR = 'rgba(255, 59, 48, 1)';
export const COLOR_RADAR_BEAM = 'rgba(255, 59, 48, 0.2)';
export const COLOR_JAMMER = 'rgba(10, 132, 255, 1)';
export const COLOR_JAMMER_BEAM = 'rgba(10, 132, 255, 0.15)';
export const COLOR_GRID = '#1e293b';
export const COLOR_TEXT = '#94a3b8';

export const INITIAL_RADARS = 2;
export const INITIAL_JAMMERS = 3;
