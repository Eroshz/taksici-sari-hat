import { PASSENGER_REACTION_LINES, TARIFF_CONFIG } from '../data/catalog';
import type {
  ActiveFare,
  DispatchOffer,
  ReceiptSummary,
  ShiftTime,
  TaxiModelSpec,
} from '../types/game';

export interface ActiveFareInitOptions {
  offer: DispatchOffer;
  shift: ShiftTime;
  taxi: TaxiModelSpec;
  useFixedBargain: boolean;
  playerWorldZ: number;
}

export function createActiveFare(opts: ActiveFareInitOptions): ActiveFare {
  const { offer, shift, taxi, useFixedBargain, playerWorldZ } = opts;
  const tariff = TARIFF_CONFIG[shift];
  const isNightTariff = shift === 'night';
  const fareMultiplier = taxi.fareMultiplier * (offer.isVip ? 1.2 : 1.0);
  const opening = Math.round(tariff.opening * fareMultiplier);

  return {
    id: offer.id,
    source: offer.source,
    passengerName: offer.passengerName,
    archetype: offer.archetype,
    destination: offer.destination,
    districtId: offer.districtId,
    isVip: offer.isVip || taxi.isVip,
    isNightTariff,
    fareMultiplier,
    useFixedBargain: useFixedBargain && offer.bargainFare !== null,
    fixedFare: offer.bargainFare ?? 0,
    totalDistanceMeters: offer.distanceMeters,
    traveledMeters: 0,
    remainingMeters: offer.distanceMeters,
    signedRemainingMeters: offer.distanceMeters,
    overshotWarned: false,
    waitingSeconds: 0,
    meteredFare: useFixedBargain && offer.bargainFare !== null ? offer.bargainFare : opening,
    mood: offer.archetype === 'fragile' ? 84 : 80,
    timeLimitSec: offer.timeLimitSec,
    elapsedSec: 0,
    hardBrakes: 0,
    collisions: 0,
    curbBumps: 0,
    nearMissCount: 0,
    nearMissBonus: 0,
    dialogueTipBonus: 0,
    radarPenalty: 0,
    dialoguesTriggered: 0,
    maxDialogues: offer.distanceMeters >= 850 ? 2 : 1,
    nextDialogueAtRatio: offer.distanceMeters >= 850 ? 0.34 : 0.42,
    bonusTipPromise: offer.bonusTip,
    palette: offer.colorPalette,
    dropoffWorldZ: playerWorldZ - offer.distanceMeters,
  };
}

export function calculateMeteredFare(
  traveledMeters: number,
  waitingSeconds: number,
  isNightTariff: boolean,
  fareMultiplier: number,
): number {
  const tariff = isNightTariff ? TARIFF_CONFIG.night : TARIFF_CONFIG.day;
  const raw =
    tariff.opening +
    (Math.max(0, traveledMeters) / 100) * tariff.per100m +
    Math.max(0, waitingSeconds) * tariff.waitPerSec;
  return Math.max(tariff.opening, Math.round(raw * fareMultiplier));
}

export function updateActiveFare(
  fare: ActiveFare,
  dt: number,
  forwardSpeedMs: number,
  playerWorldZ: number,
): void {
  fare.elapsedSec += dt;
  const deltaMeters = Math.max(0, forwardSpeedMs) * dt;
  fare.traveledMeters += deltaMeters;
  fare.signedRemainingMeters = Math.round(playerWorldZ - fare.dropoffWorldZ);
  fare.remainingMeters = Math.max(0, fare.signedRemainingMeters);

  if (forwardSpeedMs < 1.1) {
    fare.waitingSeconds += dt;
  }

  if (fare.useFixedBargain) {
    fare.meteredFare = fare.fixedFare;
  } else {
    fare.meteredFare = calculateMeteredFare(
      fare.traveledMeters,
      fare.waitingSeconds,
      fare.isNightTariff,
      fare.fareMultiplier,
    );
  }
}

export function clampMood(mood: number): number {
  return Math.max(5, Math.min(100, Math.round(mood)));
}

export function applyDrivingEventToFare(
  fare: ActiveFare,
  event: 'hard_brake' | 'collision' | 'curb_bump' | 'makas' | 'radar_fine',
  taxiComfort: number,
  amount?: number,
): { moodDelta: number; bonusDelta: number } {
  const comfortFactor = 1 / Math.max(0.7, taxiComfort);
  const fragileScale = fare.archetype === 'fragile' ? 1.45 : 1.0;

  switch (event) {
    case 'hard_brake': {
      fare.hardBrakes += 1;
      const loss = Math.round(6 * fragileScale * comfortFactor);
      fare.mood = clampMood(fare.mood - loss);
      return { moodDelta: -loss, bonusDelta: 0 };
    }
    case 'curb_bump': {
      fare.curbBumps += 1;
      const loss = Math.round(4 * fragileScale * comfortFactor);
      fare.mood = clampMood(fare.mood - loss);
      return { moodDelta: -loss, bonusDelta: 0 };
    }
    case 'collision': {
      fare.collisions += 1;
      const loss = Math.round(16 * fragileScale * comfortFactor);
      fare.mood = clampMood(fare.mood - loss);
      return { moodDelta: -loss, bonusDelta: 0 };
    }
    case 'makas': {
      fare.nearMissCount += 1;
      const bonus = amount ?? 18;
      fare.nearMissBonus += bonus;
      if (fare.archetype === 'rush') {
        fare.mood = clampMood(fare.mood + 5);
        return { moodDelta: 5, bonusDelta: bonus };
      }
      if (fare.archetype === 'fragile') {
        fare.mood = clampMood(fare.mood - 8);
        return { moodDelta: -8, bonusDelta: bonus };
      }
      fare.mood = clampMood(fare.mood + 1);
      return { moodDelta: 1, bonusDelta: bonus };
    }
    case 'radar_fine': {
      const fine = amount ?? 65;
      fare.radarPenalty += fine;
      fare.mood = clampMood(fare.mood - 5);
      return { moodDelta: -5, bonusDelta: -fine };
    }
  }
}

export function computeRideReceipt(fare: ActiveFare, randFn: () => number = Math.random): ReceiptSummary {
  const baseMeterFare = fare.useFixedBargain ? fare.fixedFare : fare.meteredFare;
  const remainingTime = fare.timeLimitSec - fare.elapsedSec;
  const timeBonus =
    remainingTime > 0
      ? Math.round(
          (fare.archetype === 'rush' ? 2.4 : 1.0) * Math.min(45, remainingTime) +
            (fare.bonusTipPromise > 0 ? fare.bonusTipPromise : 0),
        )
      : 0;

  const smoothBonusRatio =
    fare.mood >= 85 ? 0.25 : fare.mood >= 70 ? 0.14 : fare.mood >= 50 ? 0.05 : 0;
  const comfortTip = Math.round(baseMeterFare * smoothBonusRatio);
  const damagePenalty = fare.collisions * 20;

  const rawTotal =
    baseMeterFare +
    timeBonus +
    comfortTip +
    fare.dialogueTipBonus +
    fare.nearMissBonus -
    fare.radarPenalty -
    damagePenalty;
  const totalEarned = Math.max(20, Math.round(rawTotal));

  let stars = fare.mood / 20;
  if (remainingTime > 10 && fare.archetype === 'rush') stars += 0.35;
  if (fare.collisions === 0 && fare.hardBrakes <= 1) stars += 0.25;
  if (fare.collisions >= 2) stars -= 0.7;
  if (fare.radarPenalty > 0) stars -= 0.3;
  stars = Math.max(1, Math.min(5, Math.round(stars * 10) / 10));

  const lines =
    stars >= 4.0 ? PASSENGER_REACTION_LINES.goodDropoff : PASSENGER_REACTION_LINES.badDropoff;
  const comment = lines[Math.floor(randFn() * lines.length) % lines.length];

  return {
    passengerName: fare.passengerName,
    destination: fare.destination,
    archetype: fare.archetype,
    distanceKm: Math.round((fare.totalDistanceMeters / 1000) * 100) / 100,
    isNightTariff: fare.isNightTariff,
    isVip: fare.isVip,
    useFixedBargain: fare.useFixedBargain,
    baseMeterFare,
    timeBonus,
    comfortTip,
    dialogueTip: fare.dialogueTipBonus,
    nearMissBonus: fare.nearMissBonus,
    radarPenalty: fare.radarPenalty,
    damagePenalty,
    totalEarned,
    stars,
    mood: fare.mood,
    comment,
  };
}
