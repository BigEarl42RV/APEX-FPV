/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import http from 'http';
import { WebSocket } from 'ws';
import { BUILTIN_TRACKS } from '../src/data/tracks';
import { MultiplayerServerManager } from '../src/server/multiplayerServer';
import { runPhysicsStressBenchmark } from '../src/engine/physicsBenchmark';

interface WsLoadResult {
  roomsActive: number;
  clientsConnected: number;
  posesSent: number;
  poseBatchesReceived: number;
  rttAvgMs: number;
  rttP95Ms: number;
  rttP99Ms: number;
  heapDeltaMb: number;
}

function percentile(sorted: number[], pct: number): number {
  if (sorted.length === 0) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * pct))];
}

async function connectWsClient(
  url: string,
  callsign: string
): Promise<{
  ws: WebSocket;
  playerId: string;
  batchesRef: { count: number };
}> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const batchesRef = { count: 0 };
    let resolved = false;

    ws.on('error', (err) => {
      if (!resolved) reject(err);
    });

    ws.on('message', (raw) => {
      const msg = JSON.parse(raw.toString()) as {
        type: string;
        playerId?: string;
      };
      if (msg.type === 'welcome' && msg.playerId && !resolved) {
        resolved = true;
        ws.send(
          JSON.stringify({
            type: 'hello',
            identity: {
              callsign,
              frameId: 'apex-x5',
              ledColor: '#f59e0b',
              canopyColor: '#f59e0b',
              equippedBadgeId: null,
            },
          })
        );
        resolve({ ws, playerId: msg.playerId, batchesRef });
      } else if (msg.type === 'pose_batch') {
        batchesRef.count++;
      }
    });
  });
}

async function runMultiplayerStressTest(): Promise<WsLoadResult> {
  const server = http.createServer((_req, res) => {
    res.writeHead(200);
    res.end('ok');
  });
  const mpServer = new MultiplayerServerManager(server);

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const wsUrl = `ws://127.0.0.1:${port}/ws`;

  const modes = ['laser-tag', 'drone-tag', 'follow-leader', 'team-race'] as const;
  const clients: Array<{
    ws: WebSocket;
    playerId: string;
    batchesRef: { count: number };
  }> = [];

  const memBefore = process.memoryUsage().heapUsed;

  // Spin up 4 concurrent rooms (2 humans + 6 bots each = 32 simulated drones total)
  for (let r = 0; r < modes.length; r++) {
    const host = await connectWsClient(wsUrl, `BENCH-H${r}`);
    const guest = await connectWsClient(wsUrl, `BENCH-G${r}`);
    clients.push(host, guest);

    const roomCreated = new Promise<string>((resolve) => {
      const onMsg = (raw: Buffer) => {
        const msg = JSON.parse(raw.toString()) as {
          type: string;
          room?: { roomCode: string };
        };
        if (msg.type === 'room_state' && msg.room?.roomCode) {
          host.ws.off('message', onMsg);
          resolve(msg.room.roomCode);
        }
      };
      host.ws.on('message', onMsg);
    });

    host.ws.send(
      JSON.stringify({
        type: 'create_room',
        roomName: `Perf Room ${r}`,
        visibility: 'public',
        mode: modes[r],
        trackSnapshot: BUILTIN_TRACKS[r % BUILTIN_TRACKS.length],
        rules: {
          maxPlayers: 8,
          fillWithBots: true,
          botSkill: 'pro',
        },
      })
    );

    const roomCode = await roomCreated;

    await new Promise<void>((resolve) => {
      const onMsg = (raw: Buffer) => {
        const msg = JSON.parse(raw.toString()) as { type: string };
        if (msg.type === 'room_state') {
          guest.ws.off('message', onMsg);
          resolve();
        }
      };
      guest.ws.on('message', onMsg);
      guest.ws.send(JSON.stringify({ type: 'join_room', roomCodeOrId: roomCode }));
    });

    host.ws.send(JSON.stringify({ type: 'start_match' }));
  }

  // Wait for 3.0s room countdown so all 4 rooms enter active 'playing' state
  await new Promise((resolve) => setTimeout(resolve, 3200));

  let posesSent = 0;
  const rttSamples: number[] = [];

  const poseInterval = setInterval(() => {
    const now = performance.now();
    for (let i = 0; i < clients.length; i++) {
      const c = clients[i];
      if (c.ws.readyState === WebSocket.OPEN) {
        c.ws.send(
          JSON.stringify({
            type: 'pose_update',
            x: Math.sin(now * 0.002 + i) * 35,
            y: 12,
            z: Math.cos(now * 0.002 + i) * 35,
            qx: 0,
            qy: 0,
            qz: 0,
            qw: 1,
            vx: 15,
            vy: 0,
            vz: 15,
            lap: 1,
            gateIndex: 2,
          })
        );
        posesSent++;
      }
    }
  }, 50);

  const pingInterval = setInterval(() => {
    const client = clients[0];
    if (!client || client.ws.readyState !== WebSocket.OPEN) return;
    const t0 = performance.now();
    const onPong = (raw: Buffer) => {
      const msg = JSON.parse(raw.toString()) as { type: string };
      if (msg.type === 'rooms_list') {
        client.ws.off('message', onPong);
        rttSamples.push(performance.now() - t0);
      }
    };
    client.ws.on('message', onPong);
    client.ws.send(JSON.stringify({ type: 'list_rooms' }));
  }, 100);

  await new Promise((resolve) => setTimeout(resolve, 2000));

  clearInterval(poseInterval);
  clearInterval(pingInterval);

  const memAfter = process.memoryUsage().heapUsed;
  const poseBatchesReceived = clients.reduce((sum, c) => sum + c.batchesRef.count, 0);

  for (const c of clients) {
    c.ws.terminate();
  }
  mpServer.dispose();
  server.closeAllConnections?.();
  await new Promise<void>((resolve) => server.close(() => resolve()));

  const sortedRtts = [...rttSamples].sort((a, b) => a - b);
  const avgRtt =
    sortedRtts.length > 0
      ? sortedRtts.reduce((a, b) => a + b, 0) / sortedRtts.length
      : 0;

  return {
    roomsActive: modes.length,
    clientsConnected: clients.length,
    posesSent,
    poseBatchesReceived,
    rttAvgMs: Number(avgRtt.toFixed(2)),
    rttP95Ms: Number(percentile(sortedRtts, 0.95).toFixed(2)),
    rttP99Ms: Number(percentile(sortedRtts, 0.99).toFixed(2)),
    heapDeltaMb: Number(((memAfter - memBefore) / (1024 * 1024)).toFixed(2)),
  };
}

async function main() {
  console.log('\n=== STRATUM FPV AUTOMATED PERFORMANCE SUITE ===\n');

  const phys = runPhysicsStressBenchmark(12000);
  console.log(
    `[1/2] 6-DOF Physics Stress (${phys.stepsExecuted.toLocaleString()} steps in ${phys.elapsedWallMs} ms -> ${phys.stepsPerMs.toLocaleString()} steps/ms)`
  );
  console.table(
    phys.snapshot.stages
      .filter((s) => s.samples > 0)
      .map((s) => ({
        Stage: s.stage,
        'Avg (ms)': s.avgMs,
        'P95 (ms)': s.p95Ms,
        'P99 (ms)': s.p99Ms,
        'Max (ms)': s.maxMs,
        'Share %': s.shareOfPhysicsPct,
      }))
  );
  console.log(`Bottleneck Verdict: ${phys.snapshot.bottleneckReason}\n`);

  const ws = await runMultiplayerStressTest();
  console.log('[2/2] Multiplayer WebSocket Load (4 rooms · 8 humans · 24 [BOT] drones @ 20Hz)');
  console.table([
    {
      Rooms: ws.roomsActive,
      Clients: ws.clientsConnected,
      'Poses Sent': ws.posesSent,
      'Pose Batches Rx': ws.poseBatchesReceived,
      'RTT Avg (ms)': ws.rttAvgMs,
      'RTT P95 (ms)': ws.rttP95Ms,
      'RTT P99 (ms)': ws.rttP99Ms,
      'Heap Delta (MB)': ws.heapDeltaMb,
    },
  ]);

  const physicsOk =
    (phys.snapshot.stages.find((s) => s.stage === '6-DOF Total')?.p99Ms ?? 99) < 0.2;
  const wsOk = ws.rttP95Ms < 25 && ws.poseBatchesReceived > 0;

  if (!physicsOk || !wsOk) {
    console.error('\nPERF SUITE CHECK: Bottleneck threshold exceeded!');
    process.exitCode = 1;
  } else {
    console.log('\nPERF SUITE CHECK: ALL TARGETS PASSED.\n');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
