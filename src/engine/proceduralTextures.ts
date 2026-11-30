/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import * as THREE from 'three';
import type { CanopySkinId, TrackBiome } from '../types/game';

/**
 * Procedural carbon fiber weave albedo + bump CanvasTexture (zero external 404s)
 */
export function createCarbonFiberTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 128;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const cell = 16;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const alt = ((x / cell + y / cell) & 1) === 0;
      cCtx.fillStyle = alt ? '#cfcfd8' : '#7b7b86';
      cCtx.fillRect(x, y, cell, cell);
      cCtx.fillStyle = alt ? '#ededf4' : '#a4a4b0';
      cCtx.fillRect(x + 2, y + 2, cell - 4, cell - 4);

      bCtx.fillStyle = alt ? '#c8c8c8' : '#585858';
      bCtx.fillRect(x, y, cell, cell);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 4);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 4);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Procedural racing gate chevron banner texture
 */
export function createGateBannerTexture(
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, 512, 128);

  // Diagonal racing chevrons
  ctx.fillStyle = accentHex;
  for (let x = -64; x < 560; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 28, 0);
    ctx.lineTo(x + 56, 64);
    ctx.lineTo(x + 28, 128);
    ctx.lineTo(x, 128);
    ctx.lineTo(x + 28, 64);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp top & bottom trim lines
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 6, 512, 5);
  ctx.fillRect(0, 117, 512, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Procedural biome terrain texture with micro-grit & contour grid lines
 */
export function createBiomeTerrainTexture(
  biome: TrackBiome,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const palette: Record<
    TrackBiome,
    { base: string; speckA: string; speckB: string; grid: string }
  > = {
    alpine: {
      base: '#2b4232',
      speckA: '#35523d',
      speckB: '#213326',
      grid: 'rgba(255,255,255,0.04)',
    },
    coastal: {
      base: '#2f4542',
      speckA: '#3b5752',
      speckB: '#243633',
      grid: 'rgba(255,255,255,0.05)',
    },
    desert: {
      base: '#7c5338',
      speckA: '#946343',
      speckB: '#613f29',
      grid: 'rgba(255,230,180,0.05)',
    },
    urban: {
      base: '#25272d',
      speckA: '#31343c',
      speckB: '#1b1d22',
      grid: 'rgba(245,158,11,0.08)',
    },
  };

  const p = palette[biome];
  ctx.fillStyle = p.base;
  ctx.fillRect(0, 0, size, size);

  // Micro surface grain
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 3.5;
    ctx.fillStyle = i % 2 === 0 ? p.speckA : p.speckB;
    ctx.fillRect(x, y, r, r);
  }

  // Subtle spatial distance grid
  ctx.strokeStyle = p.grid;
  ctx.lineWidth = 2;
  const step = 64;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Soft radial contact shadow canvas texture
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural biome PBR detail maps (bumpMap + roughnessMap) for rich surface micro-relief
 */
export function createBiomeTerrainDetailMaps(
  biome: TrackBiome,
  maxAnisotropy: number
): { bumpMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = biome === 'urban' ? '#a8a8a8' : '#d6d6d6';
  rCtx.fillRect(0, 0, size, size);

  // Deterministic pattern seeded via simple linear congruential sequence
  let s = biome === 'alpine' ? 17 : biome === 'desert' ? 43 : biome === 'coastal' ? 79 : 113;
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < 3200; i++) {
    const x = nextRand() * size;
    const y = nextRand() * size;
    const w = biome === 'desert' ? 4 + nextRand() * 14 : 2 + nextRand() * 5;
    const h = biome === 'desert' ? 1.5 + nextRand() * 3 : 2 + nextRand() * 5;
    const bright = nextRand() > 0.5;

    bCtx.fillStyle = bright ? 'rgba(235,235,235,0.28)' : 'rgba(25,25,25,0.28)';
    bCtx.fillRect(x, y, w, h);

    rCtx.fillStyle =
      biome === 'urban'
        ? bright
          ? 'rgba(245,245,245,0.22)'
          : 'rgba(95,95,95,0.32)'
        : bright
          ? 'rgba(255,255,255,0.2)'
          : 'rgba(130,130,130,0.25)';
    rCtx.fillRect(x, y, w, h);
  }

  if (biome === 'urban') {
    // Concrete expansion joint seams with lower roughness specular edge
    bCtx.strokeStyle = 'rgba(20,20,20,0.55)';
    bCtx.lineWidth = 2;
    rCtx.strokeStyle = 'rgba(85,85,85,0.45)';
    rCtx.lineWidth = 2;
    for (let i = 0; i <= size; i += 64) {
      bCtx.beginPath();
      bCtx.moveTo(i, 0);
      bCtx.lineTo(i, size);
      bCtx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(0, i);
      bCtx.lineTo(size, i);
      bCtx.stroke();

      rCtx.beginPath();
      rCtx.moveTo(i, 0);
      rCtx.lineTo(i, size);
      rCtx.stroke();
    }
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(36, 36);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(36, 36);
  roughnessMap.anisotropy = maxAnisotropy;

  return { bumpMap, roughnessMap };
}

/**
 * Procedural PBR Canopy Skin textures (albedo map modulated by canopyColor)
 */
export function createCanopySkinTexture(
  skinId: CanopySkinId,
  maxAnisotropy: number
): THREE.CanvasTexture | null {
  if (skinId === 'factory-satin') return null;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (skinId === 'millennium-carbon') {
    // Crisp 3K diagonal carbon weave with gold championship pinstripes
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(0, 0, size, size);
    const cell = 16;
    for (let y = 0; y < size; y += cell) {
      for (let x = 0; x < size; x += cell) {
        const alt = ((x / cell + y / cell) & 1) === 0;
        ctx.fillStyle = alt ? '#71717a' : '#27272a';
        ctx.fillRect(x, y, cell, cell);
        ctx.fillStyle = alt ? '#a1a1aa' : '#52525b';
        ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
      }
    }
    ctx.fillStyle = '#fcd34d';
    ctx.fillRect(size * 0.45, 0, 8, size);
    ctx.fillRect(size * 0.55 - 8, 0, 8, size);
  } else if (skinId === 'apex-stripe') {
    // White-modulated base with bold dark carbon side vents and racing stripes
    ctx.fillStyle = '#f4f4f5';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(size * 0.34, 0, 18, size);
    ctx.fillRect(size * 0.66 - 18, 0, 18, size);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(size * 0.44, 0, 30, size);
    // Diagonal chevron accents
    ctx.fillStyle = 'rgba(24,24,27,0.35)';
    for (let y = 0; y < size; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(44, y + 28);
      ctx.lineTo(0, y + 56);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(size, y);
      ctx.lineTo(size - 44, y + 28);
      ctx.lineTo(size, y + 56);
      ctx.closePath();
      ctx.fill();
    }
  } else if (skinId === 'telemetry-vector') {
    // Low-poly digital vector splinter camo
    ctx.fillStyle = '#d4d4d8';
    ctx.fillRect(0, 0, size, size);
    const polyColors = ['#52525b', '#a1a1aa', '#27272a', '#ffffff'];
    let seed = 91;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = polyColors[i % polyColors.length];
      ctx.beginPath();
      const cx = rand() * size;
      const cy = rand() * size;
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + (rand() - 0.5) * 110, cy + (rand() - 0.5) * 110);
      ctx.lineTo(cx + (rand() - 0.5) * 110, cy + (rand() - 0.5) * 110);
      ctx.closePath();
      ctx.fill();
    }
  } else if (skinId === 'champion-chrome') {
    // Directional brushed titanium alloy with crisp center telemetry spine
    const grad = ctx.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0, '#a1a1aa');
    grad.addColorStop(0.35, '#fafafa');
    grad.addColorStop(0.5, '#d4d4d8');
    grad.addColorStop(0.65, '#fafafa');
    grad.addColorStop(1, '#a1a1aa');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let y = 0; y < size; y += 4) {
      ctx.fillRect(0, y, size, 1);
    }
    ctx.fillStyle = '#27272a';
    ctx.fillRect(size * 0.48, 0, size * 0.04, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.anisotropy = maxAnisotropy;
  return tex;
}


