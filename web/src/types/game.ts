export type ShiftTime = 'day' | 'sunset' | 'night';

export type DistrictId = 'carsi' | 'sahil' | 'tunel' | 'havalimani';

export type CameraMode = 'cockpit' | 'chase';

export type GearMode = 'D' | 'R';

export type QualityLevel = 'low' | 'medium' | 'high';

export type SteerMode = 'wheel' | 'buttons';

export type OrnamentType = 'nazar' | 'tesbih' | 'dice' | 'none';

export type HornType = 'standard' | 'dual' | 'air';

export type TaxiModelId = 'klasik' | 'sedan' | 'turkuaz' | 'turbo';

export type PassengerArchetype = 'rush' | 'fragile' | 'chatty' | 'tourist';

export type ScreenMode = 'menu' | 'playing' | 'garage' | 'paused' | 'receipt' | 'missions' | 'settings';

export type UpgradeKey = 'engine' | 'brakes' | 'tank';

export interface TaxiModelSpec {
  id: TaxiModelId;
  name: string;
  tagline: string;
  price: number;
  bodyColor: string;
  accentColor: string;
  topSpeedKmh: number;
  accel: number;
  brakePower: number;
  handling: number;
  comfort: number;
  fuelEfficiency: number;
  tankCapacity: number;
  fareMultiplier: number;
  isVip: boolean;
  hasSpoiler: boolean;
  hasStripe: boolean;
  hasTurbo: boolean;
}

export interface DistrictSpec {
  id: DistrictId;
  name: string;
  shortName: string;
  signColor: string;
  speedLimit: number;
  landmarks: string[];
}

export interface DialogueOption {
  id: string;
  label: string;
  moodDelta: number;
  tipDelta: number;
  reply: string;
  speedHint?: 'fast' | 'smooth' | 'normal';
}

export interface DialoguePrompt {
  id: string;
  archetype: PassengerArchetype;
  speaker: string;
  question: string;
  options: DialogueOption[];
  expiresIn: number;
  remaining: number;
}

export interface DispatchOffer {
  id: string;
  source: 'radio' | 'street';
  passengerName: string;
  archetype: PassengerArchetype;
  destination: string;
  districtId: DistrictId;
  distanceMeters: number;
  isVip: boolean;
  bargainFare: number | null;
  bonusTip: number;
  timeLimitSec: number;
  remainingSec: number;
  maxSec: number;
  greeting: string;
  colorPalette: PassengerPalette;
}

export interface PassengerPalette {
  shirt: string;
  pants: string;
  hair: string;
  skin: string;
  hat?: string;
}

export interface ActiveFare {
  id: string;
  source: 'radio' | 'street';
  passengerName: string;
  archetype: PassengerArchetype;
  destination: string;
  districtId: DistrictId;
  isVip: boolean;
  isNightTariff: boolean;
  fareMultiplier: number;
  useFixedBargain: boolean;
  fixedFare: number;
  totalDistanceMeters: number;
  traveledMeters: number;
  remainingMeters: number;
  signedRemainingMeters: number;
  overshotWarned: boolean;
  waitingSeconds: number;
  meteredFare: number;
  mood: number;
  timeLimitSec: number;
  elapsedSec: number;
  hardBrakes: number;
  collisions: number;
  curbBumps: number;
  nearMissCount: number;
  nearMissBonus: number;
  dialogueTipBonus: number;
  radarPenalty: number;
  dialoguesTriggered: number;
  maxDialogues: number;
  nextDialogueAtRatio: number;
  bonusTipPromise: number;
  palette: PassengerPalette;
  dropoffWorldZ: number;
}

export interface ReceiptSummary {
  passengerName: string;
  destination: string;
  archetype: PassengerArchetype;
  distanceKm: number;
  isNightTariff: boolean;
  isVip: boolean;
  useFixedBargain: boolean;
  baseMeterFare: number;
  timeBonus: number;
  comfortTip: number;
  dialogueTip: number;
  nearMissBonus: number;
  radarPenalty: number;
  damagePenalty: number;
  totalEarned: number;
  stars: number;
  mood: number;
  comment: string;
}

export type MissionMetric =
  | 'rides'
  | 'earnings'
  | 'nearmiss'
  | 'perfect_rides'
  | 'distance_km'
  | 'night_rides';

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  metric: MissionMetric;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export interface GameSettings {
  quality: QualityLevel;
  laneAssist: boolean;
  steerMode: SteerMode;
  volume: number;
  muted: boolean;
  haptics: boolean;
  cameraMode: CameraMode;
  shift: ShiftTime;
}

export interface UpgradeLevels {
  engine: number;
  brakes: number;
  tank: number;
}

export interface PlayerSaveData {
  version: number;
  cash: number;
  totalEarnings: number;
  totalRides: number;
  ratingSum: number;
  ratingCount: number;
  bestMakasCombo: number;
  ownedTaxis: TaxiModelId[];
  ownedOrnaments: OrnamentType[];
  ownedHorns: HornType[];
  selectedTaxi: TaxiModelId;
  upgrades: Record<TaxiModelId, UpgradeLevels>;
  plateText: string;
  ornament: OrnamentType;
  horn: HornType;
  lastMissionDate: string;
  missions: DailyMission[];
  settings: GameSettings;
}

export interface GearShiftEvent {
  from: string;
  to: string;
  direction: 'up' | 'down' | 'mode';
  seq: number;
}

export interface RankSpec {
  id: string;
  title: string;
  minEarnings: number;
  color: string;
}

export interface HudNotification {
  id: number;
  text: string;
  subtext?: string;
  kind: 'info' | 'bonus' | 'warn' | 'penalty' | 'dialogue';
  ttl: number;
}

export interface ContextualAction {
  type: 'pickup' | 'dropoff' | 'refuel' | 'none';
  label: string;
  hint?: string;
  progress?: number;
}

export interface BoardingStatus {
  phase: 'pickup' | 'dropoff';
  passengerName: string;
  progress: number; // 0..1
  isRadio?: boolean;
}

export interface RadioPickupInfo {
  passengerName: string;
  destination: string;
  distanceMeters: number;
  overshot: boolean;
}

export interface HudSnapshot {
  screen: ScreenMode;
  speedKmh: number;
  rpm: number;
  rpmRatio: number;
  displayGear: string;
  gearMode: GearMode;
  lastGearShift: GearShiftEvent | null;
  shiftAnimProgress: number;
  fuelPct: number;
  cash: number;
  avgRating: number;
  rankTitle: string;
  shift: ShiftTime;
  district: DistrictSpec;
  cameraMode: CameraMode;
  isBraking: boolean;
  isFlashOn: boolean;
  isInTunnel: boolean;
  steeringAngle: number;
  makasCombo: number;
  makasTimer: number;
  speedLimit: number;
  radarAheadMeters: number | null;
  radarFlashAlpha: number;
  fare: ActiveFare | null;
  overshotDropoff: boolean;
  cockpitLookActive: boolean;
  cockpitLookYaw: number;
  boardingStatus: BoardingStatus | null;
  radioPickup: RadioPickupInfo | null;
  pendingDispatch: DispatchOffer | null;
  activeDialogue: DialoguePrompt | null;
  activeSubtitle: { speaker: string; text: string; color?: string } | null;
  notification: HudNotification | null;
  contextAction: ContextualAction;
  receipt: ReceiptSummary | null;
  missions: DailyMission[];
  save: PlayerSaveData;
  isLowFuel: boolean;
  outOfFuelPrompt: boolean;
  fps: number;
}

export interface AndroidBridgeInterface {
  vibrate?: (ms: number) => void;
  isAndroid?: () => boolean;
}

declare global {
  interface Window {
    AndroidBridge?: AndroidBridgeInterface;
    onAndroidBack?: () => boolean;
    onAppVisibility?: (paused: boolean) => void;
    __TAXI_DEBUG__?: {
      setScreen: (screen: ScreenMode) => void;
      setCamera: (mode: CameraMode) => void;
      setShift: (shift: ShiftTime) => void;
      selectTaxi: (id: TaxiModelId, forceUnlock?: boolean) => void;
      spawnStreetPassengerNow: () => void;
      triggerDispatchNow: () => void;
      acceptDispatchAndDialogue: () => void;
      triggerGearShiftNow: (fromGear?: number, toGear?: number, progress?: number) => void;
      triggerPickupAnimNow: (progress?: number) => void;
      triggerDropoffAnimNow: (progress?: number) => void;
      triggerToastNow: (text: string, subtext?: string) => void;
      setSpeedKmh: (kmh: number) => void;
      setSteering: (val: number) => void;
      setCockpitLook: (yawRad: number, pitchRad?: number) => void;
      getState: () => {
        screen: ScreenMode;
        cameraMode: CameraMode;
        shift: ShiftTime;
        speedKmh: number;
        displayGear: string;
        cash: number;
        hasFare: boolean;
        hasDialogue: boolean;
        lookYaw: number;
        fps: number;
        drawCalls: number;
        selectedTaxi: TaxiModelId;
      };
    };
  }
}
