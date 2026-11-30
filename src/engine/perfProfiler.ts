/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */

export type PhysicsStageKey =
  | 'pidGyroMs'
  | 'terrainAeroMs'
  | 'obstaclesMs'
  | 'gatesMs'
  | 'totalPhysicsMs'
  | 'frameTotalMs'
  | 'webglRenderMs';

export interface StageStatsSummary {
  stage: string;
  samples: number;
  avgMs: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  maxMs: number;
  shareOfPhysicsPct: number;
  spikesOverQuarterMs: number;
}

export interface PerfProfilerSnapshot {
  enabled: boolean;
  sampleCount: number;
  estimatedFps: number;
  bottleneckStage: string;
  bottleneckReason: string;
  stages: StageStatsSummary[];
  memoryMb: { usedHeap: number; totalHeap: number } | null;
}

const BUFFER_CAPACITY = 4096;

class RingMetric {
  private readonly buf = new Float64Array(BUFFER_CAPACITY);
  private readonly sortedScratch = new Float64Array(BUFFER_CAPACITY);
  private writeIdx = 0;
  private filled = 0;
  private spikes = 0;

  push(valMs: number): void {
    this.buf[this.writeIdx] = valMs;
    this.writeIdx = (this.writeIdx + 1) % BUFFER_CAPACITY;
    if (this.filled < BUFFER_CAPACITY) this.filled++;
    if (valMs > 0.25) this.spikes++;
  }

  reset(): void {
    this.writeIdx = 0;
    this.filled = 0;
    this.spikes = 0;
  }

  summarize(
    label: string,
    physicsAvgMs: number,
    isPhysicsSubStage: boolean
  ): StageStatsSummary {
    const n = this.filled;
    if (n === 0) {
      return {
        stage: label,
        samples: 0,
        avgMs: 0,
        p50Ms: 0,
        p95Ms: 0,
        p99Ms: 0,
        maxMs: 0,
        shareOfPhysicsPct: 0,
        spikesOverQuarterMs: 0,
      };
    }

    let sum = 0;
    let max = 0;
    for (let i = 0; i < n; i++) {
      const v = this.buf[i];
      sum += v;
      if (v > max) max = v;
      this.sortedScratch[i] = v;
    }
    const slice = this.sortedScratch.subarray(0, n);
    slice.sort();

    const avg = sum / n;
    const p50 = slice[Math.min(n - 1, Math.floor(n * 0.5))];
    const p95 = slice[Math.min(n - 1, Math.floor(n * 0.95))];
    const p99 = slice[Math.min(n - 1, Math.floor(n * 0.99))];

    const share =
      isPhysicsSubStage && physicsAvgMs > 0
        ? Math.min(100, Number(((avg / physicsAvgMs) * 100).toFixed(1)))
        : label === '6-DOF Total'
          ? 100
          : 0;

    return {
      stage: label,
      samples: n,
      avgMs: Number(avg.toFixed(4)),
      p50Ms: Number(p50.toFixed(4)),
      p95Ms: Number(p95.toFixed(4)),
      p99Ms: Number(p99.toFixed(4)),
      maxMs: Number(max.toFixed(4)),
      shareOfPhysicsPct: share,
      spikesOverQuarterMs: this.spikes,
    };
  }
}

export interface StratumPerfController {
  readonly enabled: boolean;
  start: (options?: { autoLogIntervalMs?: number }) => void;
  stop: () => void;
  reset: () => void;
  getSnapshot: () => PerfProfilerSnapshot;
  report: () => PerfProfilerSnapshot;
}

class PhysicsPerfProfilerImpl implements StratumPerfController {
  public enabled = false;
  public hudEnabled = true;

  private livePidSmoothedMs = 0;
  private livePidWindowPeakMs = 0;
  private livePidWindowStartMs = 0;
  private livePidHasSample = false;

  private readonly metrics: Record<PhysicsStageKey, RingMetric> = {
    pidGyroMs: new RingMetric(),
    terrainAeroMs: new RingMetric(),
    obstaclesMs: new RingMetric(),
    gatesMs: new RingMetric(),
    totalPhysicsMs: new RingMetric(),
    frameTotalMs: new RingMetric(),
    webglRenderMs: new RingMetric(),
  };

  private autoLogTimer: number | null = null;
  private syntheticRunner: (() => PerfProfilerSnapshot) | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        const flag = params.get('perf') ?? params.get('bench');
        if (flag === '1' || flag === 'true') {
          this.start({ autoLogIntervalMs: 5000 });
        }
      } catch {
        // Ignore non-standard URL contexts
      }
    }
  }

  public start(options?: { autoLogIntervalMs?: number }): void {
    this.enabled = true;
    this.stopAutoLog();
    const intervalMs = options?.autoLogIntervalMs ?? 0;
    if (typeof window !== 'undefined' && intervalMs >= 1000) {
      this.autoLogTimer = window.setInterval(() => {
        if (this.metrics.totalPhysicsMs.summarize('6-DOF Total', 0, false).samples > 0) {
          this.report();
        }
      }, intervalMs);
    }
    if (typeof console !== 'undefined') {
      console.info(
        '%c Stratum FPV Profiler ARMED %c Call window.stratumPerf.report() anytime or fly to collect 6-DOF tick metrics. ',
        'background:#06b6d4;color:#09090b;font-weight:700;padding:2px 6px;',
        'background:#18181b;color:#e4e4e7;padding:2px 8px;'
      );
    }
  }

  public stop(): void {
    this.enabled = false;
    this.stopAutoLog();
  }

  private stopAutoLog(): void {
    if (this.autoLogTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.autoLogTimer);
      this.autoLogTimer = null;
    }
  }

  public reset(): void {
    (Object.keys(this.metrics) as PhysicsStageKey[]).forEach((k) => {
      this.metrics[k].reset();
    });
  }

  public setHudMonitoring(active: boolean): void {
    this.hudEnabled = active;
  }

  public recordLivePidTick(pidGyroMs: number): void {
    if (!this.livePidHasSample) {
      this.livePidHasSample = true;
      this.livePidSmoothedMs = pidGyroMs;
      this.livePidWindowPeakMs = pidGyroMs;
      this.livePidWindowStartMs = performance.now();
      return;
    }

    this.livePidSmoothedMs = this.livePidSmoothedMs * 0.88 + pidGyroMs * 0.12;
    const now = performance.now();
    if (now - this.livePidWindowStartMs >= 950) {
      this.livePidWindowStartMs = now;
      this.livePidWindowPeakMs = pidGyroMs;
    } else if (pidGyroMs > this.livePidWindowPeakMs) {
      this.livePidWindowPeakMs = pidGyroMs;
    }
  }

  public getLivePidSnapshot(): { pidLatencyMs: number; pidJitterMs: number } {
    if (!this.livePidHasSample) {
      return { pidLatencyMs: 0, pidJitterMs: 0 };
    }
    const jitter = Math.max(0, this.livePidWindowPeakMs - this.livePidSmoothedMs);
    return {
      pidLatencyMs: Number(this.livePidSmoothedMs.toFixed(4)),
      pidJitterMs: Number(jitter.toFixed(4)),
    };
  }

  public recordPhysicsTick(
    pidGyroMs: number,
    terrainAeroMs: number,
    obstaclesMs: number,
    gatesMs: number,
    totalPhysicsMs: number
  ): void {
    this.recordLivePidTick(pidGyroMs);
    if (!this.enabled) return;
    this.metrics.pidGyroMs.push(pidGyroMs);
    this.metrics.terrainAeroMs.push(terrainAeroMs);
    this.metrics.obstaclesMs.push(obstaclesMs);
    this.metrics.gatesMs.push(gatesMs);
    this.metrics.totalPhysicsMs.push(totalPhysicsMs);
  }

  public recordViewportFrame(frameTotalMs: number, webglRenderMs: number): void {
    if (!this.enabled) return;
    this.metrics.frameTotalMs.push(frameTotalMs);
    this.metrics.webglRenderMs.push(webglRenderMs);
  }

  public registerSyntheticRunner(fn: () => PerfProfilerSnapshot): void {
    this.syntheticRunner = fn;
  }

  public runSyntheticBenchmark(): PerfProfilerSnapshot | null {
    if (!this.syntheticRunner) return null;
    return this.syntheticRunner();
  }

  public getSnapshot(): PerfProfilerSnapshot {
    const totalSummary = this.metrics.totalPhysicsMs.summarize('6-DOF Total', 0, false);
    const physAvg = totalSummary.avgMs;

    const pid = this.metrics.pidGyroMs.summarize('1. PID & Gyro', physAvg, true);
    const terrain = this.metrics.terrainAeroMs.summarize('2. Terrain & Aero', physAvg, true);
    const obstacles = this.metrics.obstaclesMs.summarize('3. Obstacle Collision', physAvg, true);
    const gates = this.metrics.gatesMs.summarize('4. Gate Detection', physAvg, true);
    const frame = this.metrics.frameTotalMs.summarize('Viewport Tick (CPU)', physAvg, false);
    const render = this.metrics.webglRenderMs.summarize('WebGL Render Call', physAvg, false);

    const subStages = [pid, terrain, obstacles, gates];
    let topStage = subStages[0];
    for (let i = 1; i < subStages.length; i++) {
      if (subStages[i].avgMs > topStage.avgMs) topStage = subStages[i];
    }

    const bottleneckStage =
      totalSummary.samples === 0 ? 'No samples captured yet' : topStage.stage;
    const bottleneckReason =
      totalSummary.samples === 0
        ? 'Fly or run window.stratumPerf.runSyntheticBenchmark() to capture samples.'
        : `${topStage.stage} accounts for ${topStage.shareOfPhysicsPct}% of 6-DOF tick time (avg ${topStage.avgMs} ms, p99 ${topStage.p99Ms} ms).`;

    const estimatedFps =
      frame.avgMs > 0 ? Math.min(240, Math.round(1000 / Math.max(0.5, frame.avgMs))) : 0;

    let memoryMb: { usedHeap: number; totalHeap: number } | null = null;
    if (typeof performance !== 'undefined') {
      const perfMem = (
        performance as Performance & {
          memory?: { usedJSHeapSize: number; totalJSHeapSize: number };
        }
      ).memory;
      if (perfMem) {
        memoryMb = {
          usedHeap: Number((perfMem.usedJSHeapSize / (1024 * 1024)).toFixed(1)),
          totalHeap: Number((perfMem.totalJSHeapSize / (1024 * 1024)).toFixed(1)),
        };
      }
    }

    return {
      enabled: this.enabled,
      sampleCount: totalSummary.samples,
      estimatedFps,
      bottleneckStage,
      bottleneckReason,
      stages: [pid, terrain, obstacles, gates, totalSummary, frame, render],
      memoryMb,
    };
  }

  public report(): PerfProfilerSnapshot {
    const snap = this.getSnapshot();
    if (typeof console !== 'undefined') {
      console.groupCollapsed(
        `Stratum FPV Performance Report (${snap.sampleCount} physics ticks · Bottleneck: ${snap.bottleneckStage})`
      );
      console.table(
        snap.stages.map((s) => ({
          Stage: s.stage,
          Samples: s.samples,
          'Avg (ms)': s.avgMs,
          'P50 (ms)': s.p50Ms,
          'P95 (ms)': s.p95Ms,
          'P99 (ms)': s.p99Ms,
          'Max (ms)': s.maxMs,
          '6-DOF Share %': s.shareOfPhysicsPct,
          'Spikes >0.25ms': s.spikesOverQuarterMs,
        }))
      );
      console.info(snap.bottleneckReason);
      if (snap.memoryMb) {
        console.info(
          `JS Heap: ${snap.memoryMb.usedHeap} MB / ${snap.memoryMb.totalHeap} MB`
        );
      }
      console.groupEnd();
    }
    return snap;
  }
}

export const perfProfiler = new PhysicsPerfProfilerImpl();

export function installWindowPerfController(
  syntheticRunner?: () => PerfProfilerSnapshot
): void {
  if (syntheticRunner) {
    perfProfiler.registerSyntheticRunner(syntheticRunner);
  }
  if (typeof window !== 'undefined') {
    (
      window as unknown as {
        stratumPerf?: PhysicsPerfProfilerImpl;
      }
    ).stratumPerf = perfProfiler;
  }
}
