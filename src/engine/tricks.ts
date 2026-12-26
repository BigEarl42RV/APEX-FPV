/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import * as THREE from 'three';

export interface TrickFeedItem {
  id: number;
  name: string;
  points: number;
  combo: number;
}

const _localUp = new THREE.Vector3(0, 1, 0);
const _droneUp = new THREE.Vector3();

/**
 * Real-time Freestyle trick detector:
 * Tracks angular revolutions (flips/rolls), inverted hang time, powerloops,
 * Split-S dives, and proximity near-misses to award combo scores.
 */
export class FreestyleTrickDetector {
  public score = 0;
  public combo = 0;
  public comboTimer = 0; // seconds remaining before combo banks
  public maxComboTime = 4.2;
  public activeTrick: TrickFeedItem | undefined;
  public trickSeq = 0;

  private pitchAccum = 0;
  private rollAccum = 0;
  private yawAccum = 0;
  private invertedTime = 0;
  private diveStartAlt = 0;
  private wasDiving = false;
  private lastTrickCooldown = 0;
  private nearMissCooldown = 0;

  public reset(): void {
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.activeTrick = undefined;
    this.pitchAccum = 0;
    this.rollAccum = 0;
    this.yawAccum = 0;
    this.invertedTime = 0;
    this.wasDiving = false;
    this.lastTrickCooldown = 0;
    this.nearMissCooldown = 0;
  }

  private award(name: string, basePts: number): TrickFeedItem {
    this.combo = Math.min(12, this.combo + 1);
    this.comboTimer = this.maxComboTime;
    const pts = Math.round(basePts * (1 + (this.combo - 1) * 0.25));
    this.score += pts;
    this.trickSeq += 1;
    const item: TrickFeedItem = {
      id: this.trickSeq,
      name,
      points: pts,
      combo: this.combo,
    };
    this.activeTrick = item;
    this.lastTrickCooldown = 0.22;
    return item;
  }

  public registerCrash(): void {
    this.combo = 0;
    this.comboTimer = 0;
    this.pitchAccum = 0;
    this.rollAccum = 0;
    this.invertedTime = 0;
    this.wasDiving = false;
  }

  public registerGateShot(speedKmh: number): TrickFeedItem | null {
    if (speedKmh > 135) {
      return this.award('HIGH-SPEED GAP', 350);
    }
    return this.award('GATE CLEAR', 150);
  }

  public step(
    dt: number,
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    quaternion: THREE.Quaternion,
    angularVel: THREE.Vector3,
    agl: number,
    minObstacleDist: number,
    crashed: boolean
  ): TrickFeedItem | null {
    if (crashed) {
      this.registerCrash();
      return null;
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }
    if (this.lastTrickCooldown > 0) this.lastTrickCooldown -= dt;
    if (this.nearMissCooldown > 0) this.nearMissCooldown -= dt;

    let awarded: TrickFeedItem | null = null;
    const speed = velocity.length();

    // Integrate rotation revolutions when airborne
    if (agl > 1.6) {
      this.pitchAccum += angularVel.x * dt;
      this.rollAccum += angularVel.z * dt;
      this.yawAccum += angularVel.y * dt;

      // Decay slow drift so gentle banking doesn't accidentally count as a roll
      if (Math.abs(angularVel.x) < 1.1) this.pitchAccum *= Math.exp(-1.5 * dt);
      if (Math.abs(angularVel.z) < 1.1) this.rollAccum *= Math.exp(-1.5 * dt);
      if (Math.abs(angularVel.y) < 1.2) this.yawAccum *= Math.exp(-2.0 * dt);

      const fullTurn = Math.PI * 1.72;
      if (this.lastTrickCooldown <= 0) {
        if (this.pitchAccum >= fullTurn) {
          this.pitchAccum -= Math.PI * 2;
          awarded = speed > 16 ? this.award('POWERLOOP', 480) : this.award('BACKFLIP', 320);
        } else if (this.pitchAccum <= -fullTurn) {
          this.pitchAccum += Math.PI * 2;
          awarded = this.award('FRONTFLIP', 340);
        } else if (Math.abs(this.rollAccum) >= fullTurn) {
          const sign = Math.sign(this.rollAccum);
          this.rollAccum -= sign * Math.PI * 2;
          awarded = this.award(sign > 0 ? 'LEFT BARREL ROLL' : 'RIGHT BARREL ROLL', 300);
        } else if (Math.abs(this.yawAccum) >= Math.PI * 1.8 && speed > 8) {
          this.yawAccum = 0;
          awarded = this.award('360 YAW SPIN', 260);
        }
      }

      // Inverted hang-time detection
      _droneUp.copy(_localUp).applyQuaternion(quaternion);
      if (_droneUp.y < -0.35 && agl > 3.5) {
        this.invertedTime += dt;
        if (this.invertedTime >= 0.7 && this.lastTrickCooldown <= 0) {
          this.invertedTime = 0;
          awarded = this.award('INVERTED HANG', 420);
        }
      } else {
        this.invertedTime = Math.max(0, this.invertedTime - dt * 1.5);
      }

      // Split-S Dive pullout detection
      if (velocity.y < -12 && !this.wasDiving && agl > 8) {
        this.wasDiving = true;
        this.diveStartAlt = position.y;
      } else if (this.wasDiving && velocity.y > 2.5) {
        const drop = this.diveStartAlt - position.y;
        this.wasDiving = false;
        if (drop > 11 && speed > 14 && this.lastTrickCooldown <= 0) {
          awarded = this.award('SPLIT-S DIVE', 460);
        }
      }
    } else {
      this.pitchAccum = 0;
      this.rollAccum = 0;
      this.yawAccum = 0;
      this.invertedTime = 0;
      this.wasDiving = false;
    }

    // Proximity near-miss against obstacles / hazards / ground skim
    if (this.nearMissCooldown <= 0 && speed > 16) {
      if (minObstacleDist < 4.5 && minObstacleDist > 0.6) {
        this.nearMissCooldown = 1.6;
        awarded = this.award('OBSTACLE NEAR MISS', 360);
      } else if (agl < 1.9 && agl > 0.45 && speed > 22) {
        this.nearMissCooldown = 2.0;
        awarded = this.award('LOW SKIM', 240);
      }
    }

    return awarded;
  }

  public getTimerPct(): number {
    return this.combo > 0 ? Math.max(0, Math.min(100, (this.comboTimer / this.maxComboTime) * 100)) : 0;
  }
}
