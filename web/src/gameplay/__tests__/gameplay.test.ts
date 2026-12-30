import { describe, expect, it } from 'vitest';
import { MAX_VEHICLE_X, TAXI_BY_ID } from '../../data/catalog';
import {
  applyDrivingEventToFare,
  calculateMeteredFare,
  computeRideReceipt,
  createActiveFare,
  updateActiveFare,
} from '../TaksimetreSystem';
import {
  applyMissionNearMiss,
  applyMissionProgressOnRide,
  createDialoguePrompt,
  createOffer,
  generateDailyMissions,
  getRankForEarnings,
  shouldTriggerDialogue,
} from '../MissionAndDispatch';
import { createDefaultSave, getEffectiveTaxiStats, loadSave, persistSave } from '../SaveManager';
import {
  createInitialVehicleState,
  roadCurveSlope,
  roadCurveX,
  stepVehiclePhysics,
} from '../../engine/VehiclePhysics';

describe('TaksimetreSystem', () => {
  it('calculates day vs night and VIP tariffs accurately', () => {
    const dayFare = calculateMeteredFare(1000, 0, false, 1.0);
    const nightFare = calculateMeteredFare(1000, 0, true, 1.0);
    const vipDayFare = calculateMeteredFare(1000, 0, false, TAXI_BY_ID.turkuaz.fareMultiplier);

    expect(dayFare).toBe(75); // 30 opening + 10 * 4.5
    expect(nightFare).toBeGreaterThan(dayFare);
    expect(Math.round(dayFare * 1.3)).toBe(nightFare);
    expect(vipDayFare).toBe(Math.round(dayFare * 1.4));
  });

  it('tracks fixed bargain fare without drifting up with distance', () => {
    const offer = createOffer('street', 'carsi', 'day', TAXI_BY_ID.klasik, () => 0.1);
    offer.bargainFare = 120;
    const fare = createActiveFare({
      offer,
      shift: 'day',
      taxi: TAXI_BY_ID.klasik,
      useFixedBargain: true,
      playerWorldZ: 0,
    });
    updateActiveFare(fare, 2.0, 20, -40);
    expect(fare.meteredFare).toBe(120);
    expect(fare.traveledMeters).toBeCloseTo(40);
    const receipt = computeRideReceipt(fare, () => 0);
    expect(receipt.useFixedBargain).toBe(true);
    expect(receipt.baseMeterFare).toBe(120);
    expect(receipt.stars).toBeGreaterThanOrEqual(1);
    expect(receipt.stars).toBeLessThanOrEqual(5);
  });

  it('reacts differently to makas on rush vs fragile passengers', () => {
    const rushOffer = createOffer('street', 'carsi', 'day', TAXI_BY_ID.klasik, () => 0);
    rushOffer.archetype = 'rush';
    const rushFare = createActiveFare({
      offer: rushOffer,
      shift: 'day',
      taxi: TAXI_BY_ID.klasik,
      useFixedBargain: false,
      playerWorldZ: 0,
    });
    const fragileOffer = { ...rushOffer, archetype: 'fragile' as const };
    const fragileFare = createActiveFare({
      offer: fragileOffer,
      shift: 'day',
      taxi: TAXI_BY_ID.klasik,
      useFixedBargain: false,
      playerWorldZ: 0,
    });

    const rushDelta = applyDrivingEventToFare(rushFare, 'makas', 1.0, 20);
    const fragileDelta = applyDrivingEventToFare(fragileFare, 'makas', 1.0, 20);

    expect(rushDelta.moodDelta).toBeGreaterThan(0);
    expect(fragileDelta.moodDelta).toBeLessThan(0);
  });

  it('bounds star rating between 1 and 5 even with heavy penalties', () => {
    const offer = createOffer('street', 'carsi', 'night', TAXI_BY_ID.klasik, () => 0.2);
    const fare = createActiveFare({
      offer,
      shift: 'night',
      taxi: TAXI_BY_ID.klasik,
      useFixedBargain: false,
      playerWorldZ: 0,
    });
    for (let i = 0; i < 6; i++) {
      applyDrivingEventToFare(fare, 'collision', 0.9);
      applyDrivingEventToFare(fare, 'radar_fine', 0.9, 65);
    }
    const receipt = computeRideReceipt(fare, () => 0.5);
    expect(receipt.stars).toBeGreaterThanOrEqual(1);
    expect(receipt.totalEarned).toBeGreaterThanOrEqual(20);
  });
});

describe('MissionAndDispatch', () => {
  it('triggers dialogue prompts mid-ride and advances daily missions & ranks', () => {
    const offer = createOffer('radio', 'sahil', 'night', TAXI_BY_ID.turkuaz, () => 0.3);
    const fare = createActiveFare({
      offer,
      shift: 'night',
      taxi: TAXI_BY_ID.turkuaz,
      useFixedBargain: false,
      playerWorldZ: 0,
    });
    fare.traveledMeters = fare.totalDistanceMeters * 0.5;
    expect(shouldTriggerDialogue(fare)).toBe(true);

    const prompt = createDialoguePrompt(fare, new Set(), () => 0.1);
    expect(prompt.options.length).toBeGreaterThanOrEqual(2);
    expect(fare.dialoguesTriggered).toBe(1);

    const missions = generateDailyMissions(0);
    applyMissionNearMiss(missions, 5);
    const receipt = computeRideReceipt(fare, () => 0.1);
    applyMissionProgressOnRide(missions, receipt);

    expect(getRankForEarnings(0).title).toBe('Yevmiyeci');
    expect(getRankForEarnings(10500).title).toBe('Plaka Sahibi');
  });
});

describe('VehiclePhysics', () => {
  it('accelerates, brakes, reverses, clamps at curb, and drains fuel', () => {
    const taxi = TAXI_BY_ID.sedan;
    const state = createInitialVehicleState(taxi.tankCapacity);
    const startFuel = state.fuelLiters;

    for (let i = 0; i < 60; i++) {
      stepVehiclePhysics(
        state,
        { throttle: 1, brake: 0, steer: 0, gearMode: 'D', laneAssist: true },
        taxi,
        1 / 60,
      );
    }
    expect(state.speedKmh).toBeGreaterThan(20);
    expect(state.worldZ).toBeLessThan(0);
    expect(state.fuelLiters).toBeLessThan(startFuel);

    // Hard steer right should clamp cleanly at MAX_VEHICLE_X and emit curb bump
    let bumped = false;
    for (let i = 0; i < 180; i++) {
      const ev = stepVehiclePhysics(
        state,
        { throttle: 1, brake: 0, steer: 1, gearMode: 'D', laneAssist: false },
        taxi,
        1 / 60,
      );
      if (ev.curbBump) bumped = true;
    }
    expect(state.lateralX).toBeLessThanOrEqual(MAX_VEHICLE_X);
    expect(bumped).toBe(true);

    // Brake to zero then reverse
    for (let i = 0; i < 200; i++) {
      stepVehiclePhysics(
        state,
        { throttle: 0, brake: 1, steer: 0, gearMode: 'D', laneAssist: true },
        taxi,
        1 / 60,
      );
    }
    expect(state.speedKmh).toBe(0);

    for (let i = 0; i < 60; i++) {
      stepVehiclePhysics(
        state,
        { throttle: 1, brake: 0, steer: 0, gearMode: 'R', laneAssist: false },
        taxi,
        1 / 60,
      );
    }
    expect(state.speedMs).toBeLessThan(0);
    expect(state.displayGear).toBe('R');

    // Verify curve math is finite and continuous
    expect(Number.isFinite(roadCurveX(-500))).toBe(true);
    expect(Number.isFinite(roadCurveSlope(-500))).toBe(true);
  });

  it('gently pulls vehicle toward lane center when lane assist is enabled', () => {
    const taxi = TAXI_BY_ID.klasik;
    const state = createInitialVehicleState(taxi.tankCapacity);
    state.speedMs = 15;
    state.lateralX = 0.9; // drifted right of center lane (0)
    for (let i = 0; i < 60; i++) {
      stepVehiclePhysics(
        state,
        { throttle: 0.3, brake: 0, steer: 0, gearMode: 'D', laneAssist: true },
        taxi,
        1 / 60,
      );
    }
    expect(Math.abs(state.lateralX)).toBeLessThan(0.35);
  });
});

describe('SaveManager', () => {
  it('round-trips valid data and recovers gracefully from corrupt storage', () => {
    const map = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };

    const save = createDefaultSave();
    save.cash = 1450;
    save.plateText = '06 ank 42!';
    save.upgrades.klasik.engine = 2;
    persistSave(save, fakeStorage);

    const loaded = loadSave(fakeStorage);
    expect(loaded.cash).toBe(1450);
    expect(loaded.plateText).toBe('06 ANK 42');
    expect(getEffectiveTaxiStats(loaded, 'klasik').topSpeedKmh).toBeGreaterThan(
      TAXI_BY_ID.klasik.topSpeedKmh,
    );

    map.set('taksici_sari_hat_save_v1', '{broken-json');
    const recovered = loadSave(fakeStorage);
    expect(recovered.ownedTaxis).toContain('klasik');
    expect(recovered.ownedOrnaments).toContain('nazar');
    expect(recovered.ownedHorns).toContain('standard');
  });

  it('persists ownedOrnaments and ownedHorns and backfills missing arrays on old saves', () => {
    const map = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };
    const legacy = { cash: 900, ornament: 'tesbih', horn: 'dual' };
    map.set('taksici_sari_hat_save_v1', JSON.stringify(legacy));
    const loaded = loadSave(fakeStorage);
    expect(loaded.ownedOrnaments).toContain('tesbih');
    expect(loaded.ownedOrnaments).toContain('nazar');
    expect(loaded.ownedHorns).toContain('dual');
    expect(loaded.ownedHorns).toContain('standard');
  });

  it('defaults graphics quality to high for crisp textures', () => {
    expect(createDefaultSave().settings.quality).toBe('high');
  });
});

describe('AutomaticTransmissionHysteresis', () => {
  it('upshifts cleanly with gearShift event and avoids hunting around boundary speeds', () => {
    const taxi = TAXI_BY_ID.sedan;
    const state = createInitialVehicleState(taxi.tankCapacity);
    let upshiftCount = 0;
    let downshiftCount = 0;
    let sawShiftCut = false;

    // Accelerate from standstill past 52 km/h (1->2 at 24 km/h, 2->3 at 48 km/h)
    for (let i = 0; i < 180; i++) {
      const ev = stepVehiclePhysics(
        state,
        { throttle: 1, brake: 0, steer: 0, gearMode: 'D', laneAssist: true },
        taxi,
        1 / 60,
      );
      if (ev.gearShift?.direction === 'up') {
        upshiftCount += 1;
        if (state.shiftCutTimer > 0) sawShiftCut = true;
      }
    }
    expect(upshiftCount).toBeGreaterThanOrEqual(2);
    expect(sawShiftCut).toBe(true);
    expect(state.gearIndex).toBeGreaterThanOrEqual(3);

    // Hold slightly below upshift threshold (44 km/h): hysteresis should KEEP gear 3 without downshifting!
    state.gearIndex = 3;
    state.displayGear = '3';
    state.speedMs = 44 / 3.6;
    const evHold = stepVehiclePhysics(
      state,
      { throttle: 0.25, brake: 0, steer: 0, gearMode: 'D', laneAssist: true },
      taxi,
      1 / 60,
    );
    expect(evHold.gearShift).toBeNull();
    expect(state.gearIndex).toBe(3);

    // Decelerate sharply below 37 km/h -> downshifts cleanly to 2
    state.speedMs = 34 / 3.6;
    const evDown = stepVehiclePhysics(
      state,
      { throttle: 0, brake: 0.5, steer: 0, gearMode: 'D', laneAssist: true },
      taxi,
      1 / 60,
    );
    if (evDown.gearShift?.direction === 'down') downshiftCount += 1;
    expect(downshiftCount).toBe(1);
    expect(state.gearIndex).toBe(2);
  });

  it('tracks negative signedRemainingMeters when overshooting dropoff', () => {
    const offer = createOffer('street', 'carsi', 'day', TAXI_BY_ID.klasik, () => 0.1);
    const fare = createActiveFare({
      offer,
      shift: 'day',
      taxi: TAXI_BY_ID.klasik,
      useFixedBargain: false,
      playerWorldZ: 0,
    });
    updateActiveFare(fare, 1.0, 20, fare.dropoffWorldZ - 45);
    expect(fare.signedRemainingMeters).toBe(-45);
    expect(fare.remainingMeters).toBe(0);
  });

  it('creates radio dispatch offers with bounded 12s countdown and valid bargain fares', () => {
    const offer = createOffer('radio', 'carsi', 'night', TAXI_BY_ID.sedan, () => 0.15);
    expect(offer.source).toBe('radio');
    expect(offer.maxSec).toBe(12);
    expect(offer.remainingSec).toBe(12);
    expect(offer.distanceMeters).toBeGreaterThanOrEqual(780);
    if (offer.bargainFare !== null) {
      expect(offer.bargainFare).toBeGreaterThan(0);
      expect(offer.bargainFare % 5).toBe(0);
    }
  });
});
