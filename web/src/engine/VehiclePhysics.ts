import { LANE_CENTERS, MAX_VEHICLE_X } from '../data/catalog';
import type { GearMode, TaxiModelSpec } from '../types/game';

/**
 * Deterministic gentle highway curve in world X as a function of world Z.
 * Forward travel direction is -Z.
 */
export function roadCurveX(worldZ: number): number {
  return Math.sin(worldZ * 0.0042) * 14 + Math.sin(worldZ * 0.0017) * 8;
}

/** Derivative dX/dZ of roadCurveX used to align chunks, traffic, and cameras along tangent. */
export function roadCurveSlope(worldZ: number): number {
  return Math.cos(worldZ * 0.0042) * 14 * 0.0042 + Math.cos(worldZ * 0.0017) * 8 * 0.0017;
}

export interface VehicleInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 (left) .. +1 (right)
  gearMode: GearMode;
  laneAssist: boolean;
}

export interface VehicleEvents {
  hardBrake: boolean;
  curbBump: boolean;
  gearShifted: boolean;
}

export interface VehicleState {
  worldZ: number;
  lateralX: number;
  speedMs: number; // signed: + forward (-Z), - reverse (+Z)
  speedKmh: number;
  steeringAngle: number; // -1..1 smoothed
  yawOffset: number;
  pitch: number; // suspension dive/squat
  roll: number; // suspension body roll
  rpm: number;
  gearIndex: number; // 0=N, 1..5, -1=R
  displayGear: string;
  fuelLiters: number;
  tankCapacity: number;
  wheelSpin: number;
  isBraking: boolean;
}

export function createInitialVehicleState(tankCapacity = 52): VehicleState {
  return {
    worldZ: 0,
    lateralX: LANE_CENTERS[2] - 0.6,
    speedMs: 0,
    speedKmh: 0,
    steeringAngle: 0,
    yawOffset: 0,
    pitch: 0,
    roll: 0,
    rpm: 850,
    gearIndex: 0,
    displayGear: 'N',
    fuelLiters: tankCapacity,
    tankCapacity,
    wheelSpin: 0,
    isBraking: false,
  };
}

function nearestLaneCenter(x: number): number {
  let best: number = LANE_CENTERS[1];
  let bestDist = Infinity;
  for (const lane of LANE_CENTERS) {
    const d = Math.abs(x - lane);
    if (d < bestDist) {
      bestDist = d;
      best = lane;
    }
  }
  return best;
}

const GEAR_SPEED_THRESHOLDS = [0, 22, 45, 74, 108, 220];

export function stepVehiclePhysics(
  state: VehicleState,
  input: VehicleInput,
  taxi: TaxiModelSpec,
  dt: number,
  allowOutOfFuelStop = true,
): VehicleEvents {
  const events: VehicleEvents = {
    hardBrake: false,
    curbBump: false,
    gearShifted: false,
  };

  const maxSpeedMs = taxi.topSpeedKmh / 3.6;
  const maxReverseMs = 7.5; // ~27 km/h
  const hasFuel = state.fuelLiters > 0.01 || !allowOutOfFuelStop;

  // Smooth steering
  const targetSteer = Math.max(-1, Math.min(1, input.steer));
  const steerResp = Math.abs(targetSteer) > 0.02 ? 8.5 : 6.2;
  state.steeringAngle += (targetSteer - state.steeringAngle) * Math.min(1, steerResp * dt);

  const prevSpeedMs = state.speedMs;
  const throttle = hasFuel ? Math.max(0, Math.min(1, input.throttle)) : 0;
  const brake = Math.max(0, Math.min(1, input.brake));

  state.isBraking = brake > 0.1;

  // Longitudinal dynamics
  if (input.gearMode === 'D') {
    if (throttle > 0.02) {
      const speedRatio = Math.min(1, Math.max(0, state.speedMs) / maxSpeedMs);
      const accelForce = taxi.accel * (1 - 0.58 * speedRatio * speedRatio);
      state.speedMs += throttle * accelForce * dt;
    }
    if (brake > 0.02) {
      state.speedMs = Math.max(0, state.speedMs - brake * taxi.brakePower * dt);
    }
    // Natural rolling resistance + aero drag
    if (throttle <= 0.02) {
      const drag = 1.45 + state.speedMs * state.speedMs * 0.0042;
      if (state.speedMs > 0) state.speedMs = Math.max(0, state.speedMs - drag * dt);
      else if (state.speedMs < 0) state.speedMs = Math.min(0, state.speedMs + drag * dt);
    }
    state.speedMs = Math.min(maxSpeedMs, state.speedMs);
  } else {
    // Reverse gear (R)
    if (throttle > 0.02) {
      state.speedMs = Math.max(-maxReverseMs, state.speedMs - throttle * taxi.accel * 0.55 * dt);
    }
    if (brake > 0.02) {
      if (state.speedMs < 0) state.speedMs = Math.min(0, state.speedMs + brake * taxi.brakePower * dt);
      else state.speedMs = Math.max(0, state.speedMs - brake * taxi.brakePower * dt);
    }
    if (throttle <= 0.02 && state.speedMs < 0) {
      state.speedMs = Math.min(0, state.speedMs + 2.2 * dt);
    }
    if (state.speedMs > 0 && brake <= 0.02) {
      state.speedMs = Math.max(0, state.speedMs - 3.5 * dt);
    }
  }

  // Detect hard braking event for passenger comfort
  const decel = (prevSpeedMs - state.speedMs) / Math.max(0.001, dt);
  if (brake > 0.5 && prevSpeedMs > 11 && decel > 12.5) {
    events.hardBrake = true;
  }

  // Advance forward along -Z
  const deltaZ = state.speedMs * dt;
  state.worldZ -= deltaZ;
  state.wheelSpin += deltaZ / 0.36;

  // Lateral steering + optional gentle lane assist
  const absSpeed = Math.abs(state.speedMs);
  const steerAuthority = Math.min(1, absSpeed / 5.5) * (state.speedMs >= -0.05 ? 1 : -1);
  const lateralRate = (5.2 + Math.min(4.6, absSpeed * 0.14)) * taxi.handling;
  state.lateralX += state.steeringAngle * lateralRate * steerAuthority * dt;

  if (input.laneAssist && Math.abs(targetSteer) < 0.06 && absSpeed > 4.2 && state.speedMs > 0) {
    const targetLane = nearestLaneCenter(state.lateralX);
    const diff = targetLane - state.lateralX;
    if (Math.abs(diff) < 1.75) {
      state.lateralX += diff * Math.min(1, 2.2 * dt);
    }
  }

  // Curb bump & clamp
  if (state.lateralX > MAX_VEHICLE_X) {
    if (absSpeed > 4.0) events.curbBump = true;
    state.lateralX = MAX_VEHICLE_X;
    state.speedMs *= 0.96;
  } else if (state.lateralX < -MAX_VEHICLE_X) {
    if (absSpeed > 4.0) events.curbBump = true;
    state.lateralX = -MAX_VEHICLE_X;
    state.speedMs *= 0.96;
  }

  // Derived speed / gear / RPM
  state.speedKmh = Math.round(Math.abs(state.speedMs) * 3.6);
  const prevGear = state.gearIndex;
  if (state.speedMs < -0.25) {
    state.gearIndex = -1;
    state.displayGear = 'R';
    state.rpm = Math.min(4200, 1100 + Math.abs(state.speedMs) * 380);
  } else if (state.speedKmh < 1) {
    state.gearIndex = 0;
    state.displayGear = input.gearMode === 'R' ? 'R' : 'N';
    state.rpm = 820 + throttle * 2100;
  } else {
    let g = 1;
    for (let i = 1; i < GEAR_SPEED_THRESHOLDS.length; i++) {
      if (state.speedKmh >= GEAR_SPEED_THRESHOLDS[i - 1]) g = i;
    }
    state.gearIndex = Math.min(5, g);
    state.displayGear = String(state.gearIndex);
    const low = GEAR_SPEED_THRESHOLDS[state.gearIndex - 1];
    const high = Math.max(low + 20, GEAR_SPEED_THRESHOLDS[state.gearIndex]);
    const ratio = Math.min(1, Math.max(0, (state.speedKmh - low) / (high - low)));
    state.rpm = Math.round(1450 + ratio * 3850 + throttle * 650);
  }
  if (prevGear !== state.gearIndex && prevGear > 0 && state.gearIndex > 0) {
    events.gearShifted = true;
  }

  // Suspension feel
  const accelMs2 = (state.speedMs - prevSpeedMs) / Math.max(0.001, dt);
  const targetPitch = Math.max(-0.045, Math.min(0.04, accelMs2 * 0.0032));
  const targetRoll = Math.max(-0.06, Math.min(0.06, -state.steeringAngle * Math.min(1, absSpeed / 18) * 0.042));
  const targetYaw = -state.steeringAngle * Math.min(0.16, absSpeed * 0.0055) * (state.speedMs >= 0 ? 1 : -1);
  state.pitch += (targetPitch - state.pitch) * Math.min(1, 9 * dt);
  state.roll += (targetRoll - state.roll) * Math.min(1, 8 * dt);
  state.yawOffset += (targetYaw - state.yawOffset) * Math.min(1, 9 * dt);

  // Fuel drain (gentle, balanced for fun mobile play)
  const drainRate =
    ((Math.abs(deltaZ) * 0.0072) + throttle * dt * 0.095 + dt * 0.012) / Math.max(0.7, taxi.fuelEfficiency);
  state.fuelLiters = Math.max(0, state.fuelLiters - drainRate);

  return events;
}

export function getFuelPercent(state: VehicleState): number {
  if (state.tankCapacity <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((state.fuelLiters / state.tankCapacity) * 100)));
}
