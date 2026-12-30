import { TAXI_BY_ID } from '../data/catalog';
import { generateDailyMissions, getTodayKey } from './MissionAndDispatch';
import type { PlayerSaveData, TaxiModelId, UpgradeLevels } from '../types/game';

export const SAVE_STORAGE_KEY = 'taksici_sari_hat_save_v1';

function defaultUpgrades(): UpgradeLevels {
  return { engine: 0, brakes: 0, tank: 0 };
}

export function createDefaultSave(): PlayerSaveData {
  return {
    version: 1,
    cash: 250,
    totalEarnings: 0,
    totalRides: 0,
    ratingSum: 25,
    ratingCount: 5,
    bestMakasCombo: 0,
    ownedTaxis: ['klasik'],
    selectedTaxi: 'klasik',
    upgrades: {
      klasik: defaultUpgrades(),
      sedan: defaultUpgrades(),
      turkuaz: defaultUpgrades(),
      turbo: defaultUpgrades(),
    },
    plateText: '34 TKS 01',
    ornament: 'nazar',
    horn: 'standard',
    lastMissionDate: getTodayKey(),
    missions: generateDailyMissions(0),
    settings: {
      quality: 'medium',
      laneAssist: true,
      steerMode: 'wheel',
      volume: 0.75,
      muted: false,
      haptics: true,
      cameraMode: 'cockpit',
      shift: 'day',
    },
  };
}

export function sanitizePlate(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9ĞÜŞİÖÇ ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || '34 TKS 01').slice(0, 11);
}

export function loadSave(storage?: Pick<Storage, 'getItem'>): PlayerSaveData {
  const defaults = createDefaultSave();
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    if (!store) return defaults;
    const raw = store.getItem(SAVE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    if (!parsed || typeof parsed !== 'object') return defaults;

    const merged: PlayerSaveData = {
      ...defaults,
      ...parsed,
      ownedTaxis:
        Array.isArray(parsed.ownedTaxis) && parsed.ownedTaxis.length > 0
          ? parsed.ownedTaxis.filter((id): id is TaxiModelId => id in TAXI_BY_ID)
          : ['klasik'],
      upgrades: {
        klasik: { ...defaultUpgrades(), ...(parsed.upgrades?.klasik ?? {}) },
        sedan: { ...defaultUpgrades(), ...(parsed.upgrades?.sedan ?? {}) },
        turkuaz: { ...defaultUpgrades(), ...(parsed.upgrades?.turkuaz ?? {}) },
        turbo: { ...defaultUpgrades(), ...(parsed.upgrades?.turbo ?? {}) },
      },
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
      },
      plateText: sanitizePlate(typeof parsed.plateText === 'string' ? parsed.plateText : defaults.plateText),
    };

    if (!merged.ownedTaxis.includes('klasik')) {
      merged.ownedTaxis.unshift('klasik');
    }
    if (!merged.ownedTaxis.includes(merged.selectedTaxi)) {
      merged.selectedTaxi = 'klasik';
    }

    // Refresh daily missions if date changed
    const today = getTodayKey();
    if (merged.lastMissionDate !== today || !Array.isArray(merged.missions) || merged.missions.length !== 3) {
      merged.lastMissionDate = today;
      merged.missions = generateDailyMissions(merged.totalRides + today.charCodeAt(today.length - 1));
    }

    return merged;
  } catch {
    return defaults;
  }
}

export function persistSave(data: PlayerSaveData, storage?: Pick<Storage, 'setItem'>): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    if (!store) return;
    store.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function getAverageRating(save: PlayerSaveData): number {
  if (save.ratingCount <= 0) return 5.0;
  return Math.round((save.ratingSum / save.ratingCount) * 10) / 10;
}

export function getEffectiveTaxiStats(save: PlayerSaveData, taxiId: TaxiModelId = save.selectedTaxi) {
  const base = TAXI_BY_ID[taxiId];
  const up = save.upgrades[taxiId] ?? defaultUpgrades();
  return {
    ...base,
    topSpeedKmh: Math.round(base.topSpeedKmh * (1 + up.engine * 0.08)),
    accel: base.accel * (1 + up.engine * 0.08),
    brakePower: base.brakePower * (1 + up.brakes * 0.1),
    comfort: base.comfort * (1 + up.brakes * 0.1),
    tankCapacity: Math.round(base.tankCapacity * (1 + up.tank * 0.18)),
  };
}
