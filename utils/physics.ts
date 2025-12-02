import { Position, Radar, Jammer } from '../types';
import { RADAR_CONSTANT, JAMMER_CONSTANT, NOISE_FLOOR } from '../constants';

export const getDistance = (p1: Position, p2: Position) => {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
};

export const degreesToRadians = (deg: number) => (deg * Math.PI) / 180;
export const radiansToDegrees = (rad: number) => (rad * 180) / Math.PI;

/**
 * Calculates if a target is within the radar's beam width.
 */
export const isInBeam = (radar: Radar, targetPos: Position): boolean => {
  const dx = targetPos.x - radar.position.x;
  const dy = targetPos.y - radar.position.y;
  let angleToTarget = radiansToDegrees(Math.atan2(dy, dx));
  
  // Normalize to 0-360
  if (angleToTarget < 0) angleToTarget += 360;
  
  let diff = Math.abs(angleToTarget - radar.angle);
  if (diff > 180) diff = 360 - diff;
  
  return diff <= (radar.beamWidth / 2);
};

/**
 * Radar Equation: S = (Pt * G * Sigma) / ((4pi)^3 * R^4)
 * Simplified: S = K / R^4
 */
export const calculateSignalPower = (radar: Radar, target: Jammer): number => {
  const dist = getDistance(radar.position, target.position);
  if (dist === 0) return Infinity;
  // Apply beam gain constraint
  if (!isInBeam(radar, target.position)) return 0;
  
  return (radar.transmitPower * RADAR_CONSTANT) / Math.pow(dist, 4);
};

/**
 * Jamming Equation: J = (Pj * Gj * Gr) / (4pi * R^2)
 * Simplified: J = K / R^2
 */
export const calculateJammingPower = (radar: Radar, jammer: Jammer): number => {
  // Assuming Main Lobe jamming (jamming enters radar receiver)
  // Even if radar beam isn't pointing at jammer, side lobes exist, 
  // but for this sim, we assume jamming is effective if jammer targets radar
  if (jammer.targetRadarId !== radar.id) return 0;

  const dist = getDistance(radar.position, jammer.position);
  if (dist === 0) return Infinity;
  
  return (jammer.power * JAMMER_CONSTANT) / Math.pow(dist, 2);
};

export const calculateSNR = (signal: number, noise: number, jamming: number): number => {
  const totalInterference = noise + jamming;
  if (totalInterference === 0) return 100; // Max clarity
  const ratio = signal / totalInterference;
  return 10 * Math.log10(ratio); // Return dB
};