/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import React from 'react';
import { Pause, Play, X } from 'lucide-react';
import { formatRaceTime } from './FpvOsdHud';

export type ReplayCameraMode = 'fpv' | 'chase' | 'trackside' | 'orbit';

export interface ReplayEvent {
  t: number;
  kind: 'gate' | 'lap' | 'finish' | 'crash' | 'trick';
  label: string;
}

export interface ReplayData {
  trackName: string;
  events: ReplayEvent[];
}

export interface ReplayState {
  playing: boolean;
  currentMs: number;
  durationMs: number;
  speed: number;
  camera: ReplayCameraMode;
  activeEventLabel?: string | null;
}

interface ReplayDockProps {
  replay: ReplayData;
  state: ReplayState;
  onTogglePlay: () => void;
  onSeek: (ms: number) => void;
  onSpeed: (speed: number) => void;
  onCamera: (cam: ReplayCameraMode) => void;
  onExit: () => void;
}

const SPEED_OPTIONS = [0.25, 0.5, 1, 2];
const CAMERA_OPTIONS: Array<{ id: ReplayCameraMode; label: string }> = [
  { id: 'fpv', label: 'FPV' },
  { id: 'chase', label: 'Chase' },
  { id: 'trackside', label: 'Trackside' },
  { id: 'orbit', label: 'Orbit' },
];

export const ReplayDock: React.FC<ReplayDockProps> = ({
  replay,
  state,
  onTogglePlay,
  onSeek,
  onSpeed,
  onCamera,
  onExit,
}) => {
  const duration = Math.max(1, state.durationMs);

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between p-4 sm:p-5">
      {/* Top minimal title bar */}
      <div className="flex items-start justify-between gap-2">
        <div className="[text-shadow:0_1px_4px_rgba(0,0,0,0.95)]">
          <div className="font-mono-tabular text-[10px] tracking-widest uppercase text-amber-400">
            3D Replay Theater
          </div>
          <div className="font-display text-lg sm:text-xl font-bold text-white">
            {replay.trackName}
          </div>
        </div>

        <button
          type="button"
          onClick={onExit}
          className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-950/90 border border-white/15 text-xs font-semibold text-white hover:bg-zinc-800 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Exit Replay
        </button>
      </div>

      {/* Active Event Banner */}
      {state.activeEventLabel && (
        <div className="self-center font-display text-lg font-bold tracking-wider text-amber-300 [text-shadow:0_1px_4px_rgba(0,0,0,0.95)]">
          {state.activeEventLabel}
        </div>
      )}

      {/* Bottom playback control dock */}
      <div className="pointer-events-auto w-full max-w-3xl mx-auto rounded-xl bg-zinc-950/92 border border-white/15 p-3 sm:p-3.5 space-y-2.5">
        {/* Timeline scrubber with event marker ticks */}
        <div className="relative flex items-center gap-3">
          <span className="font-mono-tabular text-[11px] text-white w-12">
            {formatRaceTime(state.currentMs)}
          </span>
          <div className="relative flex-1 flex items-center">
            <input
              type="range"
              min={0}
              max={duration}
              step={20}
              value={state.currentMs}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="w-full accent-amber-400 relative z-10 cursor-pointer"
              aria-label="Replay timeline"
            />
            {replay.events.map((ev, idx) => {
              const pct = Math.max(0, Math.min(100, (ev.t / duration) * 100));
              const color =
                ev.kind === 'crash'
                  ? 'bg-rose-500'
                  : ev.kind === 'lap' || ev.kind === 'finish'
                    ? 'bg-amber-300'
                    : ev.kind === 'trick'
                      ? 'bg-cyan-400'
                      : 'bg-emerald-400';
              return (
                <div
                  key={`${ev.t}_${idx}`}
                  title={ev.label}
                  className={`absolute top-1/2 -translate-y-1/2 w-1 h-3 rounded-sm pointer-events-none ${color}`}
                  style={{ left: `${pct}%` }}
                />
              );
            })}
          </div>
          <span className="font-mono-tabular text-[11px] text-zinc-400 w-12 text-right">
            {formatRaceTime(duration)}
          </span>
        </div>

        {/* Play/Pause + Speed + Camera Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className="w-8 h-8 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 flex items-center justify-center cursor-pointer"
              aria-label={state.playing ? 'Pause' : 'Play'}
            >
              {state.playing ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            <div className="flex items-center gap-1">
              {SPEED_OPTIONS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onSpeed(spd)}
                  className={`px-2 py-1 rounded text-[11px] font-mono-tabular font-semibold cursor-pointer transition-colors ${
                    state.speed === spd
                      ? 'bg-white/20 text-white'
                      : 'text-zinc-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1">
            {CAMERA_OPTIONS.map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => onCamera(cam.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  state.camera === cam.id
                    ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/50'
                    : 'text-zinc-300 border border-transparent hover:bg-white/10'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
