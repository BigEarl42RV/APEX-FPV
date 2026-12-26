/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import React, { useMemo } from 'react';
import type { TrackDef } from '../types/game';

interface MiniMapRadarProps {
  track: TrackDef;
  droneX: number;
  droneZ: number;
  headingDeg: number;
  nextGateIndex: number;
}

const SIZE = 128;
const PAD = 14;

/**
 * Compact, zero-API-key SVG track radar synced to the drone's world (X, Z) coordinates.
 * Works offline across both built-in and Google Maps circuits.
 */
export const MiniMapRadar: React.FC<MiniMapRadarProps> = ({
  track,
  droneX,
  droneZ,
  headingDeg,
  nextGateIndex,
}) => {
  const layout = useMemo(() => {
    const gates = track.gates;
    if (gates.length === 0) return null;

    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (const g of gates) {
      const gx = g.position[0];
      const gz = g.position[2];
      if (gx < minX) minX = gx;
      if (gx > maxX) maxX = gx;
      if (gz < minZ) minZ = gz;
      if (gz > maxZ) maxZ = gz;
    }

    const spanX = Math.max(20, maxX - minX);
    const spanZ = Math.max(20, maxZ - minZ);
    const scale = (SIZE - PAD * 2) / Math.max(spanX, spanZ);
    const offsetX = (SIZE - spanX * scale) * 0.5;
    const offsetZ = (SIZE - spanZ * scale) * 0.5;

    const project = (x: number, z: number): [number, number] => [
      offsetX + (x - minX) * scale,
      offsetZ + (z - minZ) * scale,
    ];

    const gatePts = gates.map((g, idx) => ({
      id: g.id,
      idx,
      xy: project(g.position[0], g.position[2]),
    }));

    const pathD =
      gatePts.length > 1
        ? `${gatePts
            .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.xy[0].toFixed(1)},${p.xy[1].toFixed(1)}`)
            .join(' ')} Z`
        : '';

    const obstacles = track.obstacles.slice(0, 24).map((o) => ({
      xy: project(o.x, o.z),
      r: Math.max(1.2, Math.min(3.5, o.radius * scale)),
    }));

    return { project, gatePts, pathD, obstacles };
  }, [track]);

  if (!layout) return null;

  const [dxRaw, dzRaw] = layout.project(droneX, droneZ);
  const dx = Math.max(6, Math.min(SIZE - 6, dxRaw));
  const dz = Math.max(6, Math.min(SIZE - 6, dzRaw));

  return (
    <div
      className="pointer-events-none w-28 h-28 sm:w-32 sm:h-32 rounded-lg overflow-hidden border border-white/15 bg-zinc-950/75 shadow-xl"
      aria-label="Track minimap radar"
    >
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full h-full">
        {/* Subtle crosshair rings */}
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={SIZE * 0.36}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Track loop outline */}
        {layout.pathD && (
          <path
            d={layout.pathD}
            fill="none"
            stroke="#f59e0b"
            strokeOpacity="0.65"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}

        {/* Obstacles */}
        {layout.obstacles.map((o, i) => (
          <circle
            key={i}
            cx={o.xy[0]}
            cy={o.xy[1]}
            r={o.r}
            fill="rgba(161,161,170,0.35)"
          />
        ))}

        {/* Gate markers */}
        {layout.gatePts.map((g) => {
          const isNext = g.idx === nextGateIndex;
          const isStart = g.idx === 0;
          return (
            <circle
              key={g.id}
              cx={g.xy[0]}
              cy={g.xy[1]}
              r={isNext ? 3.8 : isStart ? 3 : 2.1}
              fill={isNext ? '#10b981' : isStart ? '#f59e0b' : 'rgba(255,255,255,0.75)'}
              stroke="#09090b"
              strokeWidth="1"
            />
          );
        })}

        {/* Pilot directional chevron */}
        <g transform={`translate(${dx.toFixed(1)} ${dz.toFixed(1)}) rotate(${headingDeg.toFixed(1)})`}>
          <path
            d="M0,-6 L4.5,5 L0,2.5 L-4.5,5 Z"
            fill="#22d3ee"
            stroke="#09090b"
            strokeWidth="1"
          />
        </g>
      </svg>
    </div>
  );
};
