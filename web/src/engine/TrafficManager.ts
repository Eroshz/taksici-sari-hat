import * as THREE from 'three';
import { LANE_CENTERS } from '../data/catalog';
import { roadCurveSlope, roadCurveX } from './VehiclePhysics';
import type { MeshFactory, TrafficRig } from './MeshFactory';

interface TrafficCar {
  rig: TrafficRig;
  lane: 0 | 1 | 2;
  worldZ: number;
  speedMs: number;
  nearMissAwarded: boolean;
  hitCooldown: number;
}

const CAR_COLORS = ['#EF4444', '#3B82F6', '#10B981', '#F97316', '#E2E8F0', '#8B5CF6', '#14B8A6', '#F59E0B'];
const CAR_KINDS: TrafficRig['kind'][] = ['sedan', 'sedan', 'sedan', 'van', 'van', 'truck', 'bus', 'police'];

export class TrafficManager {
  public readonly group = new THREE.Group();
  private cars: TrafficCar[] = [];
  private maxCars = 14;
  private sirenTimer = 0;

  constructor(private meshes: MeshFactory) {
    this.initPool();
  }

  private initPool(): void {
    for (let i = 0; i < this.maxCars; i++) {
      const kind = CAR_KINDS[i % CAR_KINDS.length];
      const color = kind === 'police' ? '#FFFFFF' : CAR_COLORS[i % CAR_COLORS.length];
      const rig = this.meshes.createTrafficVehicle(kind, color);
      const lane = (i % 3) as 0 | 1 | 2;
      const worldZ = -48 - i * 24;
      const speedMs = this.laneBaseSpeed(lane) + (i % 4) * 0.8;
      this.group.add(rig.root);
      this.cars.push({
        rig,
        lane,
        worldZ,
        speedMs,
        nearMissAwarded: false,
        hitCooldown: 0,
      });
    }
  }

  private laneBaseSpeed(lane: 0 | 1 | 2): number {
    // Left lane fastest, right lane slowest
    return lane === 0 ? 18.5 : lane === 1 ? 14.0 : 10.5;
  }

  setDensity(count: number): void {
    this.maxCars = Math.max(8, Math.min(this.cars.length, count));
    this.cars.forEach((c, i) => {
      c.rig.root.visible = i < this.maxCars;
    });
  }

  reset(playerWorldZ: number): void {
    this.cars.forEach((car, i) => {
      car.lane = (i % 3) as 0 | 1 | 2;
      car.worldZ = playerWorldZ - 42 - i * 25;
      car.speedMs = this.laneBaseSpeed(car.lane) + ((i * 3) % 4) * 0.7;
      car.nearMissAwarded = false;
      car.hitCooldown = 0;
    });
  }

  update(
    dt: number,
    playerWorldZ: number,
    playerLateralX: number,
    playerSpeedMs: number,
    playerHalfW = 0.94,
    playerHalfL = 2.1,
  ): {
    collided: boolean;
    nearMissCount: number;
    collisionPushZ: number;
    collisionPushX: number;
  } {
    this.sirenTimer += dt;
    const flash = Math.floor(this.sirenTimer * 6) % 2 === 0;
    const playerCurveX = roadCurveX(playerWorldZ);

    let collided = false;
    let nearMissCount = 0;
    let collisionPushZ = 0;
    let collisionPushX = 0;

    for (let i = 0; i < this.maxCars; i++) {
      const car = this.cars[i];
      if (!car.rig.root.visible) continue;

      if (car.hitCooldown > 0) car.hitCooldown -= dt;

      // Police siren animation
      if (car.rig.sirenRed && car.rig.sirenBlue) {
        car.rig.sirenRed.color.setHex(flash ? 0xff2222 : 0x551111);
        car.rig.sirenBlue.color.setHex(flash ? 0x112266 : 0x3b82f6);
      }

      // Simple safe following distance inside same lane
      let targetSpeed = this.laneBaseSpeed(car.lane);
      let braking = false;
      for (let j = 0; j < this.maxCars; j++) {
        if (i === j) continue;
        const other = this.cars[j];
        if (other.lane !== car.lane) continue;
        const gap = car.worldZ - other.worldZ; // >0 if other is ahead (-Z)
        const minGap = car.rig.halfLength + other.rig.halfLength + 10;
        if (gap > 0 && gap < minGap) {
          targetSpeed = Math.min(targetSpeed, other.speedMs * 0.85);
          braking = true;
        }
      }
      car.speedMs += (targetSpeed - car.speedMs) * Math.min(1, 2.2 * dt);
      car.worldZ -= car.speedMs * dt;
      car.rig.tailMat.color.setHex(braking ? 0xff4444 : 0xb91c1c);

      // Spin wheels
      const dSpin = (car.speedMs * dt) / 0.36;
      for (const w of car.rig.wheels) w.rotation.x -= dSpin;

      // Recycle far behind or far ahead cars without overlapping another car in same lane
      const relZ = car.worldZ - playerWorldZ; // negative is ahead
      if (relZ > 45 || relZ < -310) {
        let chosenLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
        let candidateZ = playerWorldZ - 210 - Math.random() * 95;
        for (let attempt = 0; attempt < 8; attempt++) {
          const testLane = ((chosenLane + attempt) % 3) as 0 | 1 | 2;
          const testZ = playerWorldZ - 205 - Math.random() * 105 - attempt * 6;
          let clear = true;
          for (let j = 0; j < this.maxCars; j++) {
            if (i === j || !this.cars[j].rig.root.visible) continue;
            if (this.cars[j].lane === testLane && Math.abs(this.cars[j].worldZ - testZ) < 28) {
              clear = false;
              break;
            }
          }
          if (clear) {
            chosenLane = testLane;
            candidateZ = testZ;
            break;
          }
        }
        car.lane = chosenLane;
        car.worldZ = candidateZ;
        car.speedMs = this.laneBaseSpeed(car.lane) + Math.random() * 2.5;
        car.nearMissAwarded = false;
      }

      const laneX = LANE_CENTERS[car.lane];
      const worldX = roadCurveX(car.worldZ) - playerCurveX + laneX;
      car.rig.root.position.set(worldX, 0, car.worldZ - playerWorldZ);
      car.rig.root.rotation.y = Math.atan(roadCurveSlope(car.worldZ));

      // Collision check against player taxi
      const dx = playerLateralX - laneX;
      const dz = Math.abs(playerWorldZ - car.worldZ);
      const sumW = playerHalfW + car.rig.halfWidth - 0.16;
      const sumL = playerHalfL + car.rig.halfLength - 0.25;

      if (Math.abs(dx) < sumW && dz < sumL) {
        if (car.hitCooldown <= 0) {
          car.hitCooldown = 0.7;
          collided = true;
          collisionPushX = dx >= 0 ? 0.65 : -0.65;
          collisionPushZ = 0.8;
        }
      } else if (
        !car.nearMissAwarded &&
        playerSpeedMs > 14.5 && // > ~52 km/h
        dz < sumL + 1.2 &&
        Math.abs(dx) >= sumW &&
        Math.abs(dx) < sumW + 1.25
      ) {
        car.nearMissAwarded = true;
        nearMissCount += 1;
      }
    }

    return { collided, nearMissCount, collisionPushZ, collisionPushX };
  }

  dispose(): void {
    for (const c of this.cars) {
      this.group.remove(c.rig.root);
    }
    this.cars = [];
  }
}
