# Stratum FPV (`APEX-FPV`)

A 6-DOF 3D FPV drone racing simulator built with **React 19**, **Three.js**, **TypeScript**, and **WebSockets**, packaged as an installable Progressive Web App (PWA) with real-time multiplayer, custom drone building, hardware gamepad support, and optional real-world circuit mapping via Google Maps Platform.

> **Status:** Active development — live demo link & gameplay GIF coming soon.

---

## Highlights

- **Custom 6-DOF Flight Physics & Audio:** Dedicated physics engine (`src/engine/physics.ts`), procedural Web Audio synthesis (`src/engine/audio.ts`), procedural textures (`src/engine/proceduralTextures.ts`), and sky/impact effects (`src/engine/skyAndEffects.ts`).
- **Real-Time WebSocket Multiplayer:** Node/Express + `ws` server (`server.ts`, `src/server/multiplayerServer.ts`) managing public rooms, low-latency pose broadcasts, and `/api/health` / `/api/multiplayer/rooms` endpoints.
- **Custom Track Builder & Real-World Circuits:** Built-in tracks (`src/data/tracks.ts`) plus procedural track geometry (`src/engine/trackBuilder.ts`) and optional Google Maps integration (`WorldMapModal.tsx`, `offlineTrackCache.ts`).
- **Hardware & Touch Controls:** Calibratable gamepad/RC controller support (`src/engine/gamepad.ts`, `GamepadConfigModal.tsx`) alongside mobile touch sticks (`TouchController.tsx`) and responsive posture detection (`useDevicePosture.ts`).
- **Garage, Career & League Systems:** Custom frame/part bench (`BuildBenchPanel.tsx`, `src/data/droneBuilder.ts`), pilot progression (`src/data/progression.ts`), and league seasons (`src/data/league.ts`).
- **Installable PWA:** Service worker via `vite-plugin-pwa` (`src/sw.ts`) with offline track caching and install prompts.
- **Built-In Performance & Deployment Verification:** Includes a physics + WebSocket load benchmark (`scripts/perf-suite.ts`) and an end-to-end production smoke test (`scripts/verify-deploy.ts`).

---

## Architecture

```text
APEX-FPV/
├── server.ts                  # Express HTTP + WebSocket multiplayer entrypoint
├── src/
│   ├── engine/                # Three.js viewport, 6-DOF physics, audio, gamepad, tracks
│   │   ├── FpvViewport.tsx
│   │   ├── physics.ts
│   │   ├── physicsBenchmark.ts
│   │   ├── perfProfiler.ts
│   │   ├── trackBuilder.ts
│   │   ├── droneMesh.ts
│   │   ├── gamepad.ts
│   │   └── multiplayerClient.ts
│   ├── server/                # MultiplayerServerManager (room lifecycle & WS broadcast)
│   ├── components/            # HUD/OSD, garage, build bench, world map, modals, touch UI
│   ├── data/                  # Tracks, drones, parts, career, league, progression
│   ├── hooks/                 # Device posture, gamepad menu nav, PWA install state
│   ├── types/                 # Game and multiplayer TypeScript contracts
│   ├── utils/                 # Maps error handling & offline track cache
│   └── sw.ts                  # Custom PWA service worker (injectManifest)
└── scripts/
    ├── perf-suite.ts          # Physics stress + WS RTT (avg/p95/p99) load test
    └── verify-deploy.ts       # Production build, HTTP headers, PWA & /ws smoke test
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Three.js, Motion, Lucide Icons
- **Backend:** Express 4, `ws` (WebSockets), esbuild (production server bundle)
- **PWA:** `vite-plugin-pwa` (custom `injectManifest` service worker)
- **Optional Integrations:** Google Maps Platform (`@vis.gl/react-google-maps`), Gemini API (`@google/genai`)
- **Tooling:** Bun (`bun.lock`) / Node.js 22

---

## Getting Started

### Prerequisites
- **Node.js 22+**
- **Bun** (recommended, matches `bun.lock`) or npm

### 1. Install dependencies
```bash
bun install
```

### 2. Configure environment variables (optional)
Copy `.env.example` to `.env` if you want Google Maps real-world circuits or Gemini API features:
```bash
cp .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_GOOGLE_MAPS_API_KEY` | Optional | Google Maps JavaScript API key for real-world circuits (restrict by HTTP referrer & API scope) |
| `GEMINI_API_KEY` | Optional | Server-side Gemini API key |
| `APP_URL` | Optional | Public origin URL when hosted |
| `VITE_ALLOWED_ORIGINS` | Optional | Comma-separated hostnames allowed by runtime domain lock |

### 3. Run in development
```bash
bun run dev
```
The Express + Vite dev server starts on `http://localhost:3000` by default (configurable via `PORT`).

---

## Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start development server (`tsx server.ts`) |
| `bun run lint` | Type-check the project (`tsc --noEmit`) |
| `bun run build` | Build frontend (`dist/`) and bundle server (`server.js`) |
| `bun run start` | Run the production server (`node server.js`) |
| `bun run preview` | Preview the built frontend with Vite |
| `bun run verify:deploy` | Run production bundle, HTTP route/header, PWA, and `/ws` handshake checks |
| `bun run perf` | Run physics stress benchmark and WebSocket load test (RTT & heap delta) |
| `bun run clean` | Remove build outputs (`dist/` and `server.js`) |

---

## License & Copyright

© 2026 SampsonSystem's LLC. All Rights Reserved.  
This repository is currently marked `UNLICENSED` / proprietary in `package.json`. Please contact the repository owner before redistributing or reusing code.
