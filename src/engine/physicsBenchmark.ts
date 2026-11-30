/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import {
  DEFAULT_RATES,
  computeDroneStats,
  createDefaultUpgrades,
} from '../data/drones';
import { BUILTIN_TRACKS } from '../data/tracks';
import type { StickInputs, TrackDef } from '../types/game';
import { createInitialPhysicsState, stepDronePhysics } from './physics';
import { perfProfiler, type PerfProfilerSnapshot } from './perfProfiler';

export interface PhysicsBenchmarkResult {
  stepsExecuted: number;
  elapsedWallMs: number;
  stepsPerMs: number;
  snapshot: PerfProfilerSnapshot;
}

/**
 * Runs a deterministic 6-DOF flight sweep across built-in and high-density
 * terrain-elevation tracks so bottlenecks in PID, terrain, obstacles, or gates
 * can be measured consistently in Node CLI or browser DevTools.
 */
export function runPhysicsStressBenchmark(stepsPerTrack = 12000): PhysicsBenchmarkResult {
  const prevEnabled = perfProfiler.enabled;
  perfProfiler.reset();
  perfProfiler.start();

  const stats = computeDroneStats('apex-x5', createDefaultUpgrades(), DEFAULT_RATES, 1);

  // Include a synthetic Google-Elevation-style dense 80-obstacle circuit
  const denseElevTrack: TrackDef = {
    ...BUILTIN_TRACKS[0],
    id: 'bench-dense-elevation',
    name: 'Benchmark Dense Elevation',
    elevationProfileM: Array.from({ length: 64 }, (_, i) => 120 + Math.sin(i * 0.35) * 45),
    obstacles: Array.from({ length: 80 }, (_, i) => {
      const ang = (i / 80) * Math.PI * 2;
      const r = 32 + (i % 7) * 28;
      return {
        x: Math.cos(ang) * r,
        z: Math.sin(ang) * r,
        radius: 2.6,
        height: 14,
        kind: 'pylon',
      };
    }),
  };

  const suiteTracks = [...BUILTIN_TRACKS, denseElevTrack];
  const dt = 1 / 120;
  const sticks: StickInputs = { throttle: 0.72, yaw: 0.15, pitch: 0.32, roll: -0.18 };

  // Warmup JIT
  const warmState = createInitialPhysicsState(suiteTracks[0], stats);
  for (let i = 0; i < 600; i++) {
    stepDronePhysics(warmState, sticks, stats, DEFAULT_RATES, 'acro', suiteTracks[0], dt, i * 8, undefined, 0.5);
  }
  perfProfiler.reset();

  let totalSteps = 0;
  const wallStart = performance.now();

  for (let t = 0; t < suiteTracks.length; t++) {
    const trk = suiteTracks[t];
    const state = createInitialPhysicsState(trk, stats);
    for (let i = 0; i < stepsPerTrack; i++) {
      sticks.yaw = Math.sin(i * 0.02) * 0.45;
      sticks.roll = Math.cos(i * 0.017) * 0.35;
      sticks.pitch = 0.25 + Math.sin(i * 0.011) * 0.25;
      stepDronePhysics(
        state,
        sticks,
        stats,
        DEFAULT_RATES,
        'acro',
        trk,
        dt,
        i * dt * 1000,
        undefined,
        0.5
      );
      if (state.finished) {
        state.finished = false;
        state.currentLap = 1;
        state.currentGateIndex = 0;
      }
      totalSteps++;
    }
  }

  const elapsedWallMs = Math.max(0.01, performance.now() - wallStart);
  const snapshot = perfProfiler.getSnapshot();

  if (!prevEnabled) {
    perfProfiler.stop();
  }

  return {
    stepsExecuted: totalSteps,
    elapsedWallMs: Number(elapsedWallMs.toFixed(2)),
    stepsPerMs: Number((totalSteps / elapsedWallMs).toFixed(1)),
    snapshot,
  };
}
