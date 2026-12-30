import {
  DAILY_MISSION_POOL,
  DIALOGUE_TEMPLATES,
  DISTRICTS,
  PASSENGER_GREETINGS,
  PASSENGER_NAMES,
  PASSENGER_PALETTES,
  RANKS,
  TARIFF_CONFIG,
} from '../data/catalog';
import type {
  ActiveFare,
  DailyMission,
  DialoguePrompt,
  DispatchOffer,
  DistrictId,
  PassengerArchetype,
  RankSpec,
  ReceiptSummary,
  ShiftTime,
  TaxiModelSpec,
} from '../types/game';

let nextOfferId = 1;

function pick<T>(list: readonly T[], rand: () => number): T {
  return list[Math.floor(rand() * list.length) % list.length];
}

export function getRankForEarnings(totalEarnings: number): RankSpec {
  let result = RANKS[0];
  for (const rank of RANKS) {
    if (totalEarnings >= rank.minEarnings) {
      result = rank;
    }
  }
  return result;
}

export function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function generateDailyMissions(seedOffset = 0): DailyMission[] {
  const pool = [...DAILY_MISSION_POOL];
  const chosen: DailyMission[] = [];
  let idx = Math.abs(seedOffset) % pool.length;
  for (let i = 0; i < 3; i++) {
    const template = pool[(idx + i * 2) % pool.length];
    chosen.push({
      ...template,
      progress: 0,
      claimed: false,
    });
  }
  return chosen;
}

export function createOffer(
  source: 'radio' | 'street',
  currentDistrictId: DistrictId,
  shift: ShiftTime,
  taxi: TaxiModelSpec,
  rand: () => number = Math.random,
): DispatchOffer {
  const archetypes: PassengerArchetype[] = ['rush', 'fragile', 'chatty', 'tourist'];
  const archetype = pick(archetypes, rand);
  const passengerName = pick(PASSENGER_NAMES[archetype], rand);
  const greeting = pick(PASSENGER_GREETINGS[archetype], rand);
  const colorPalette = pick(PASSENGER_PALETTES, rand);

  // Choose destination district (often adjacent or airport for VIP)
  const targetDistrict =
    source === 'radio' && rand() < 0.55
      ? pick(DISTRICTS, rand)
      : DISTRICTS[(DISTRICTS.findIndex((d) => d.id === currentDistrictId) + 1) % DISTRICTS.length];
  const destination = pick(targetDistrict.landmarks, rand);

  const isVip = source === 'radio' && taxi.isVip && rand() < 0.45;
  const distanceMeters =
    source === 'radio'
      ? Math.round((780 + rand() * 540) / 20) * 20
      : Math.round((540 + rand() * 480) / 20) * 20;

  const tariff = TARIFF_CONFIG[shift];
  const estMeter =
    (tariff.opening + (distanceMeters / 100) * tariff.per100m) *
    taxi.fareMultiplier *
    (isVip ? 1.2 : 1.0);

  // 45% of street or radio rides offer an optional fixed bargain fare
  const hasBargain = !isVip && rand() < 0.42;
  const bargainFare = hasBargain ? Math.round((estMeter * (0.94 + rand() * 0.24)) / 5) * 5 : null;

  const bonusTip = source === 'radio' ? (isVip ? 85 : 35) : archetype === 'rush' ? 25 : 0;
  const avgSpeedMs = archetype === 'rush' ? 19 : 14;
  const timeLimitSec = Math.round(distanceMeters / avgSpeedMs + 22);

  return {
    id: `offer_${nextOfferId++}`,
    source,
    passengerName,
    archetype,
    destination,
    districtId: targetDistrict.id,
    distanceMeters,
    isVip,
    bargainFare,
    bonusTip,
    timeLimitSec,
    remainingSec: source === 'radio' ? 12 : 30,
    maxSec: source === 'radio' ? 12 : 30,
    greeting,
    colorPalette,
  };
}

export function shouldTriggerDialogue(fare: ActiveFare): boolean {
  if (fare.dialoguesTriggered >= fare.maxDialogues) return false;
  const ratio = fare.traveledMeters / Math.max(100, fare.totalDistanceMeters);
  return ratio >= fare.nextDialogueAtRatio;
}

export function createDialoguePrompt(
  fare: ActiveFare,
  usedIds: Set<string>,
  rand: () => number = Math.random,
): DialoguePrompt {
  const candidates = DIALOGUE_TEMPLATES.filter(
    (t) => t.archetypes.includes(fare.archetype) && !usedIds.has(t.id),
  );
  const template =
    candidates.length > 0 ? pick(candidates, rand) : pick(DIALOGUE_TEMPLATES, rand);
  usedIds.add(template.id);

  fare.dialoguesTriggered += 1;
  fare.nextDialogueAtRatio = Math.min(0.82, fare.nextDialogueAtRatio + 0.34);

  return {
    id: `${template.id}_${fare.dialoguesTriggered}`,
    archetype: fare.archetype,
    speaker: fare.passengerName,
    question: template.question,
    options: template.options.map((o) => ({ ...o })),
    expiresIn: 9,
    remaining: 9,
  };
}

export function applyMissionProgressOnRide(
  missions: DailyMission[],
  receipt: ReceiptSummary,
): number {
  let newlyCompleted = 0;
  for (const m of missions) {
    if (m.claimed) continue;
    const prev = m.progress;
    switch (m.metric) {
      case 'rides':
        m.progress += 1;
        break;
      case 'earnings':
        m.progress += receipt.totalEarned;
        break;
      case 'perfect_rides':
        if (receipt.stars >= 4.5) m.progress += 1;
        break;
      case 'distance_km':
        m.progress = Math.round((m.progress + receipt.distanceKm) * 100) / 100;
        break;
      case 'night_rides':
        if (receipt.isNightTariff) m.progress += 1;
        break;
      default:
        break;
    }
    if (prev < m.target && m.progress >= m.target) {
      newlyCompleted += 1;
    }
  }
  return newlyCompleted;
}

export function applyMissionNearMiss(missions: DailyMission[], count = 1): void {
  for (const m of missions) {
    if (!m.claimed && m.metric === 'nearmiss') {
      m.progress += count;
    }
  }
}
