import * as THREE from 'three';
import {
  CURB_X,
  HORNS,
  ORNAMENTS,
  PASSENGER_REACTION_LINES,
  TARIFF_CONFIG,
  TAXI_BY_ID,
  UPGRADE_META,
} from '../data/catalog';
import {
  applyMissionNearMiss,
  applyMissionProgressOnRide,
  createDialoguePrompt,
  createOffer,
  getRankForEarnings,
  shouldTriggerDialogue,
} from '../gameplay/MissionAndDispatch';
import {
  getAverageRating,
  getEffectiveTaxiStats,
  loadSave,
  persistSave,
  sanitizePlate,
} from '../gameplay/SaveManager';
import {
  applyDrivingEventToFare,
  clampMood,
  computeRideReceipt,
  createActiveFare,
  updateActiveFare,
} from '../gameplay/TaksimetreSystem';
import type {
  ActiveFare,
  CameraMode,
  ContextualAction,
  DialoguePrompt,
  DispatchOffer,
  GearMode,
  GearShiftEvent,
  HornType,
  HudNotification,
  HudSnapshot,
  OrnamentType,
  PlayerSaveData,
  QualityLevel,
  ReceiptSummary,
  ScreenMode,
  ShiftTime,
  TaxiModelId,
  UpgradeKey,
} from '../types/game';
import { AudioEngine } from './AudioEngine';
import { CameraAndMirrors } from './CameraAndMirrors';
import { MeshFactory, type CockpitRig, type TaxiExteriorRig, type VoxelCharacterRig } from './MeshFactory';
import { TextureFactory } from './TextureFactory';
import { TrafficManager } from './TrafficManager';
import {
  createInitialVehicleState,
  getFuelPercent,
  roadCurveSlope,
  roadCurveX,
  stepVehiclePhysics,
  type VehicleState,
} from './VehiclePhysics';
import { WorldChunkManager } from './WorldChunkManager';

interface StreetPassengerSpawn {
  offer: DispatchOffer;
  worldZ: number;
  charRig: VoxelCharacterRig;
  beacon: THREE.Group;
  wavePhase: number;
}

export class GameEngine {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private textures: TextureFactory;
  private meshes: MeshFactory;
  private world: WorldChunkManager;
  private traffic: TrafficManager;
  private camSystem: CameraAndMirrors;
  public readonly audio = new AudioEngine();

  private hemiLight: THREE.HemisphereLight;
  private dirLight: THREE.DirectionalLight;

  private exteriorRig!: TaxiExteriorRig;
  private cockpitRig!: CockpitRig;
  private rearPassengerRig: VoxelCharacterRig | null = null;
  private streetPassenger: StreetPassengerSpawn | null = null;
  private dropoffBeacon: THREE.Group | null = null;

  public save: PlayerSaveData;
  private vehicle: VehicleState;
  private screen: ScreenMode = 'menu';
  private prevScreenBeforeModal: ScreenMode = 'menu';
  private gearMode: GearMode = 'D';
  private inputThrottle = 0;
  private inputBrake = 0;
  private inputSteer = 0;
  private glanceInput = 0;
  private isFlashOn = false;
  private flashTimer = 0;

  private activeFare: ActiveFare | null = null;
  private pendingDispatch: DispatchOffer | null = null;
  private activeDialogue: DialoguePrompt | null = null;
  private usedDialogueIds = new Set<string>();
  private activeSubtitle: { speaker: string; text: string; color?: string; ttl: number } | null = null;
  private notification: HudNotification | null = null;
  private notifSeq = 1;
  private receipt: ReceiptSummary | null = null;

  // Automatic gear-shift animation state
  private shiftAnimTimer = 0;
  private readonly shiftAnimDuration = 0.56;
  private shiftAnimHold = false;
  private shiftAnimSeq = 0;
  private lastGearShift: GearShiftEvent | null = null;
  private leverAngle = 0.08;
  private tmpWheelHandPos = new THREE.Vector3();
  private tmpKnobPos = new THREE.Vector3();
  private tmpShoulderPos = new THREE.Vector3(0.06, 0.89, 0.04);
  private tmpArmMid = new THREE.Vector3();
  private overshotDropoff = false;

  private streetSpawnCooldown = 3.5;
  private dispatchCooldown = 9.0;
  private makasCombo = 0;
  private makasTimer = 0;
  private radarFlashAlpha = 0;
  private refuelProgress = 0;
  private hardBrakeCooldown = 0;
  private curbCooldown = 0;
  private pendulumAngle = 0;
  private pendulumVel = 0;
  private isInTunnel = false;
  private lastDistrictName = '';
  private currentDistrictSpec;
  private nearbyFuelMeters: number | null = null;
  private radarAheadMeters: number | null = null;
  private outOfFuelPrompt = false;

  private rafId = 0;
  private lastFrameTime = 0;
  private hudEmitAccum = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private fpsValue = 60;
  private appPaused = false;

  private onHudUpdate: (snapshot: HudSnapshot) => void;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
  ) {
    this.onHudUpdate = onHudUpdate;
    this.save = loadSave();

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: this.save.settings.quality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.textures = new TextureFactory(this.renderer.capabilities.getMaxAnisotropy?.() ?? 4);
    this.meshes = new MeshFactory(this.textures);
    this.world = new WorldChunkManager(this.meshes, this.textures);
    this.traffic = new TrafficManager(this.meshes);
    this.camSystem = new CameraAndMirrors(window.innerWidth / Math.max(1, window.innerHeight));

    this.hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x334155, 0.95);
    this.dirLight = new THREE.DirectionalLight(0xffffff, 1.05);
    this.dirLight.position.set(18, 34, 20);
    this.scene.add(this.hemiLight, this.dirLight);
    this.scene.add(this.world.group);
    this.scene.add(this.traffic.group);

    const effStats = getEffectiveTaxiStats(this.save);
    this.vehicle = createInitialVehicleState(effStats.tankCapacity);
    this.currentDistrictSpec = this.world.getDistrictAtWorldZ(0);

    this.rebuildTaxiRigs();
    this.applyQuality(this.save.settings.quality);
    this.applyShiftLighting(this.save.settings.shift);
    this.audio.setVolume(this.save.settings.volume, this.save.settings.muted);
    this.world.update(0);
    this.traffic.reset(0);
    this.handleResize();

    window.addEventListener('resize', this.handleResize);
    this.installGlobalHooks();
    this.emitHud();

    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private installGlobalHooks(): void {
    window.onAndroidBack = () => {
      if (this.screen === 'playing') {
        this.setScreen('paused');
        return true;
      }
      if (this.screen === 'paused') {
        this.setScreen('playing');
        return true;
      }
      if (this.screen === 'garage' || this.screen === 'missions' || this.screen === 'settings') {
        this.setScreen(this.prevScreenBeforeModal === 'paused' ? 'paused' : 'menu');
        return true;
      }
      if (this.screen === 'receipt') {
        this.closeReceipt();
        return true;
      }
      return false;
    };

    window.onAppVisibility = (paused: boolean) => {
      this.appPaused = paused;
      this.audio.setPaused(paused);
      if (paused && this.screen === 'playing') {
        this.setScreen('paused');
      }
    };

    window.__TAXI_DEBUG__ = {
      setScreen: (s) => this.setScreen(s),
      setCamera: (m) => this.setCameraMode(m),
      setShift: (sh) => this.setShift(sh),
      selectTaxi: (id, forceUnlock) => {
        if (forceUnlock && !this.save.ownedTaxis.includes(id)) {
          this.save.ownedTaxis.push(id);
        }
        this.save.selectedTaxi = id;
        this.rebuildTaxiRigs();
        this.emitHud();
      },
      spawnStreetPassengerNow: () => this.spawnStreetPassenger(32),
      triggerDispatchNow: () => this.spawnRadioDispatch(),
      acceptDispatchAndDialogue: () => {
        if (!this.pendingDispatch) this.spawnRadioDispatch();
        if (this.pendingDispatch) {
          this.acceptDispatch(false);
        }
        if (this.activeFare) {
          this.activeFare.traveledMeters = this.activeFare.totalDistanceMeters * 0.48;
          this.activeDialogue = createDialoguePrompt(this.activeFare, this.usedDialogueIds);
          this.emitHud();
        }
      },
      triggerGearShiftNow: (fromGear = 1, toGear = 2, progress = 0.44) => {
        this.vehicle.gearIndex = toGear;
        this.vehicle.displayGear = String(toGear);
        this.vehicle.shiftDirection = toGear >= fromGear ? 'up' : 'down';
        this.vehicle.shiftCutTimer = 0.14;
        this.shiftAnimSeq += 1;
        this.lastGearShift = {
          from: String(fromGear),
          to: String(toGear),
          direction: toGear >= fromGear ? 'up' : 'down',
          seq: this.shiftAnimSeq,
        };
        this.shiftAnimTimer = this.shiftAnimDuration * (1 - Math.max(0.05, Math.min(0.95, progress)));
        this.shiftAnimHold = true;
        this.updateCockpitGearAnim(0);
        this.emitHud();
      },
      triggerToastNow: (text, subtext) => {
        this.showNotification(text, subtext, 'bonus', 4.0);
        this.emitHud();
      },
      setSpeedKmh: (kmh) => {
        this.vehicle.speedMs = kmh / 3.6;
        this.vehicle.speedKmh = kmh;
      },
      setSteering: (v) => {
        this.inputSteer = v;
        this.vehicle.steeringAngle = v;
      },
      getState: () => ({
        screen: this.screen,
        cameraMode: this.save.settings.cameraMode,
        shift: this.save.settings.shift,
        speedKmh: this.vehicle.speedKmh,
        displayGear: this.vehicle.displayGear,
        cash: this.save.cash,
        hasFare: this.activeFare !== null,
        hasDialogue: this.activeDialogue !== null,
        fps: this.fpsValue,
        drawCalls: this.renderer.info.render.calls,
        selectedTaxi: this.save.selectedTaxi,
      }),
    };
  }

  private handleResize = (): void => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.renderer.setSize(w, h, false);
    this.camSystem.resize(w, h);
  };

  private vibrate(ms: number): void {
    if (!this.save.settings.haptics) return;
    try {
      if (window.AndroidBridge?.vibrate) {
        window.AndroidBridge.vibrate(ms);
      } else if (navigator.vibrate) {
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore unsupported haptics
    }
  }

  private rebuildTaxiRigs(): void {
    if (this.exteriorRig) this.scene.remove(this.exteriorRig.root);
    if (this.cockpitRig) this.scene.remove(this.cockpitRig.root);

    this.exteriorRig = this.meshes.createTaxiExterior(this.save.selectedTaxi, this.save.plateText);
    this.cockpitRig = this.meshes.createCockpitRig(this.save.selectedTaxi, this.save.ornament);
    this.scene.add(this.exteriorRig.root, this.cockpitRig.root);
    this.camSystem.attachMirrors(this.cockpitRig, this.save.settings.quality);

    if (this.activeFare) {
      this.setBackseatPassenger(this.activeFare);
      this.setRoofStatus('DOLU');
    } else {
      this.setRoofStatus('BOŞ');
    }

    const stats = getEffectiveTaxiStats(this.save);
    this.vehicle.tankCapacity = stats.tankCapacity;
    this.vehicle.fuelLiters = Math.min(this.vehicle.fuelLiters, stats.tankCapacity);
    this.syncRigVisibility();
  }

  private setRoofStatus(status: 'BOŞ' | 'DOLU'): void {
    if (!this.exteriorRig || this.exteriorRig.roofStatus === status) return;
    this.exteriorRig.roofStatus = status;
    this.exteriorRig.roofSignMat.map = this.textures.getRoofSignTexture(status);
    this.exteriorRig.roofSignMat.emissive.setHex(status === 'BOŞ' ? 0x22c55e : 0xef4444);
    this.exteriorRig.roofSignMat.needsUpdate = true;
  }

  private setBackseatPassenger(fare: ActiveFare | null): void {
    if (this.rearPassengerRig) {
      this.cockpitRig.rearPassengerSlot.remove(this.rearPassengerRig.root);
      this.rearPassengerRig = null;
    }
    if (fare) {
      this.rearPassengerRig = this.meshes.createVoxelCharacter(fare.palette, true);
      // Eyes sit on -Z, facing the driver and rear-view mirror
      this.rearPassengerRig.root.rotation.y = 0;
      this.cockpitRig.rearPassengerSlot.add(this.rearPassengerRig.root);
    }
  }

  private syncRigVisibility(): void {
    const isPlaying = this.screen === 'playing' || this.screen === 'paused' || this.screen === 'receipt';
    this.traffic.group.visible = isPlaying;
    if (!isPlaying) {
      this.exteriorRig.root.visible = true;
      this.cockpitRig.root.visible = false;
      this.exteriorRig.root.position.set(0, 0, 0);
      this.exteriorRig.root.rotation.set(0, 0, 0);
      this.exteriorRig.lightBeams.visible = false;
    } else if (this.save.settings.cameraMode === 'cockpit') {
      this.exteriorRig.root.visible = false;
      this.cockpitRig.root.visible = true;
    } else {
      this.exteriorRig.root.visible = true;
      this.cockpitRig.root.visible = false;
    }
  }

  private applyQuality(level: QualityLevel): void {
    const maxDpr = level === 'low' ? 1.0 : level === 'medium' ? 1.45 : 1.75;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.traffic.setDensity(level === 'low' ? 10 : level === 'medium' ? 13 : 14);
    this.camSystem.attachMirrors(this.cockpitRig, level);
  }

  private applyShiftLighting(shift: ShiftTime): void {
    this.world.setShift(shift);
    if (shift === 'day') {
      this.scene.background = new THREE.Color('#7DD3FC');
      this.scene.fog = new THREE.Fog('#BAE6FD', 95, 240);
      this.hemiLight.color.set('#E0F2FE');
      this.hemiLight.groundColor.set('#64748B');
      this.hemiLight.intensity = 1.05;
      this.dirLight.color.set('#FFFBEB');
      this.dirLight.intensity = 1.1;
      this.dirLight.position.set(22, 36, 18);
    } else if (shift === 'sunset') {
      this.scene.background = new THREE.Color('#FB923C');
      this.scene.fog = new THREE.Fog('#FDBA74', 90, 230);
      this.hemiLight.color.set('#FED7AA');
      this.hemiLight.groundColor.set('#475569');
      this.hemiLight.intensity = 0.85;
      this.dirLight.color.set('#F97316');
      this.dirLight.intensity = 1.15;
      this.dirLight.position.set(-28, 16, 14);
    } else {
      this.scene.background = new THREE.Color('#0B1120');
      this.scene.fog = new THREE.Fog('#172554', 78, 220);
      this.hemiLight.color.set('#60A5FA');
      this.hemiLight.groundColor.set('#1E293B');
      this.hemiLight.intensity = 0.72;
      this.dirLight.color.set('#DBEAFE');
      this.dirLight.intensity = 0.52;
      this.dirLight.position.set(16, 28, 18);
    }
    this.updateHeadlights();
    this.world.update(this.vehicle.worldZ);
  }

  private updateHeadlights(): void {
    const on = this.save.settings.shift === 'night' || this.isInTunnel || this.isFlashOn;
    if (this.exteriorRig) {
      this.exteriorRig.lightBeams.visible = on;
      this.exteriorRig.headLightMat.emissiveIntensity = on ? (this.isFlashOn ? 1.8 : 1.0) : 0.25;
      this.exteriorRig.tailLightMat.emissiveIntensity = this.vehicle.isBraking ? 1.8 : on ? 0.85 : 0.35;
    }
    if (this.cockpitRig) {
      this.cockpitRig.headLightBeams.visible = on;
    }
  }

  // ---- Public UI Controls ----

  public setThrottle(val: number): void {
    this.audio.unlock();
    this.inputThrottle = Math.max(0, Math.min(1, val));
  }

  public setBrake(val: number): void {
    this.audio.unlock();
    this.inputBrake = Math.max(0, Math.min(1, val));
  }

  public setSteer(val: number): void {
    this.inputSteer = Math.max(-1, Math.min(1, val));
  }

  public setGlance(dir: number): void {
    this.glanceInput = Math.max(-1, Math.min(1, dir));
  }

  public toggleGear(): void {
    const prev = this.gearMode;
    this.gearMode = this.gearMode === 'D' ? 'R' : 'D';
    this.triggerGearShiftAnim(prev, this.gearMode, 'mode');
    this.vibrate(18);
    this.emitHud();
  }

  public closeModal(): void {
    this.setScreen(this.prevScreenBeforeModal === 'paused' ? 'paused' : 'menu');
  }

  private triggerGearShiftAnim(from: string, to: string, direction: 'up' | 'down' | 'mode'): void {
    const taxi = getEffectiveTaxiStats(this.save);
    this.shiftAnimSeq += 1;
    this.lastGearShift = { from, to, direction, seq: this.shiftAnimSeq };
    this.shiftAnimTimer = this.shiftAnimDuration;
    this.shiftAnimHold = false;
    this.audio.playGearShift(direction, taxi.hasTurbo);
    if (direction !== 'mode') {
      this.vibrate(12);
    }
  }

  public honk(): void {
    this.audio.playHorn(this.save.horn);
    this.vibrate(30);
    // Honking near a waiting street passenger greets them
    if (this.streetPassenger && Math.abs(this.vehicle.worldZ - this.streetPassenger.worldZ) < 28) {
      this.showSubtitle(this.streetPassenger.offer.passengerName, 'Buradayım usta, sağa yanaş!', '#FACC15');
    }
  }

  public flashLights(): void {
    this.audio.playClick();
    this.isFlashOn = true;
    this.flashTimer = 0.45;
    this.updateHeadlights();
    this.vibrate(16);
  }

  public setCameraMode(mode: CameraMode): void {
    this.audio.playClick();
    this.save.settings.cameraMode = mode;
    persistSave(this.save);
    this.syncRigVisibility();
    this.emitHud();
  }

  public toggleCamera(): void {
    this.setCameraMode(this.save.settings.cameraMode === 'cockpit' ? 'chase' : 'cockpit');
  }

  public setShift(shift: ShiftTime): void {
    this.audio.playClick();
    this.save.settings.shift = shift;
    persistSave(this.save);
    this.applyShiftLighting(shift);
    this.emitHud();
  }

  public setScreen(screen: ScreenMode): void {
    this.audio.playClick();
    if ((screen === 'garage' || screen === 'missions' || screen === 'settings') && this.screen !== screen) {
      this.prevScreenBeforeModal = this.screen === 'paused' ? 'paused' : 'menu';
    }
    this.screen = screen;
    this.syncRigVisibility();
    if (screen !== 'playing') {
      this.inputThrottle = 0;
      this.inputBrake = 0;
      this.inputSteer = 0;
    }
    this.emitHud();
  }

  public startNewDrive(): void {
    this.audio.unlock();
    this.audio.playClick();
    const stats = getEffectiveTaxiStats(this.save);
    this.vehicle = createInitialVehicleState(stats.tankCapacity);
    this.gearMode = 'D';
    this.shiftAnimTimer = 0;
    this.shiftAnimHold = false;
    this.lastGearShift = null;
    this.overshotDropoff = false;
    this.activeFare = null;
    this.pendingDispatch = null;
    this.activeDialogue = null;
    this.receipt = null;
    this.usedDialogueIds.clear();
    this.makasCombo = 0;
    this.makasTimer = 0;
    this.outOfFuelPrompt = false;
    this.clearStreetPassenger();
    this.clearDropoffBeacon();
    this.setBackseatPassenger(null);
    this.setRoofStatus('BOŞ');
    this.world.update(0);
    this.traffic.reset(0);
    this.streetSpawnCooldown = 2.0;
    this.dispatchCooldown = 7.0;
    this.screen = 'playing';
    this.syncRigVisibility();
    this.showNotification('İyi Seferler!', `${TARIFF_CONFIG[this.save.settings.shift].label} Tarifesi Aktif`, 'info', 2.4);
    this.spawnStreetPassenger(42);
    this.emitHud();
  }

  public toggleMute(): void {
    this.save.settings.muted = !this.save.settings.muted;
    this.audio.setVolume(this.save.settings.volume, this.save.settings.muted);
    persistSave(this.save);
    this.emitHud();
  }

  public updateSettings(patch: Partial<PlayerSaveData['settings']>): void {
    this.save.settings = { ...this.save.settings, ...patch };
    if (patch.quality) this.applyQuality(patch.quality);
    if (patch.shift) this.applyShiftLighting(patch.shift);
    if (patch.volume !== undefined || patch.muted !== undefined) {
      this.audio.setVolume(this.save.settings.volume, this.save.settings.muted);
    }
    persistSave(this.save);
    this.emitHud();
  }

  public buyOrSelectTaxi(id: TaxiModelId): void {
    this.audio.playClick();
    const spec = TAXI_BY_ID[id];
    if (this.save.ownedTaxis.includes(id)) {
      this.save.selectedTaxi = id;
    } else if (this.save.cash >= spec.price) {
      this.save.cash -= spec.price;
      this.save.ownedTaxis.push(id);
      this.save.selectedTaxi = id;
      this.audio.playCashChime();
      this.showNotification(`${spec.name} Alındı!`, 'Garajda seçildi', 'bonus', 2.5);
    } else {
      this.showNotification('Yetersiz Kasa', `${spec.price} ₺ gerekli`, 'warn', 2.0);
      this.emitHud();
      return;
    }
    persistSave(this.save);
    this.rebuildTaxiRigs();
    this.emitHud();
  }

  public buyUpgrade(key: UpgradeKey): void {
    const id = this.save.selectedTaxi;
    const up = this.save.upgrades[id];
    const lvl = up[key];
    if (lvl >= 3) return;
    const cost = UPGRADE_META[key].costs[lvl];
    if (this.save.cash < cost) {
      this.showNotification('Yetersiz Kasa', `${cost} ₺ gerekli`, 'warn', 1.8);
      this.emitHud();
      return;
    }
    this.save.cash -= cost;
    up[key] = lvl + 1;
    const stats = getEffectiveTaxiStats(this.save);
    this.vehicle.tankCapacity = stats.tankCapacity;
    this.vehicle.fuelLiters = stats.tankCapacity;
    this.audio.playCashChime();
    persistSave(this.save);
    this.showNotification(`${UPGRADE_META[key].name} Seviye ${up[key]}`, UPGRADE_META[key].bonusPerLevel, 'bonus', 2.2);
    this.emitHud();
  }

  public setPlateText(text: string): void {
    this.save.plateText = sanitizePlate(text);
    persistSave(this.save);
    if (this.exteriorRig) {
      this.exteriorRig.plateMat.map = this.textures.getPlateTexture(this.save.plateText);
      this.exteriorRig.plateMat.needsUpdate = true;
    }
    this.audio.playClick();
    this.showNotification('Plaka Güncellendi!', this.save.plateText, 'bonus', 2.0);
    this.emitHud();
  }

  public selectOrnament(id: OrnamentType): void {
    const meta = ORNAMENTS.find((o) => o.id === id);
    if (!meta) return;
    const owned = this.save.ownedOrnaments.includes(id);
    if (!owned) {
      if (this.save.cash < meta.cost) {
        this.showNotification('Yetersiz Kasa', `${meta.label} için ${meta.cost} ₺ gerekli`, 'warn', 2.0);
        this.emitHud();
        return;
      }
      this.save.cash -= meta.cost;
      this.save.ownedOrnaments.push(id);
      this.audio.playCashChime();
      this.showNotification(`${meta.label} Alındı!`, `-${meta.cost} ₺ • Aynaya takıldı`, 'bonus', 2.2);
    } else {
      this.audio.playClick();
      this.showNotification(`${meta.label} Seçildi`, 'Ayna süsü güncellendi', 'info', 1.5);
    }
    this.save.ornament = id;
    persistSave(this.save);
    this.rebuildTaxiRigs();
    this.emitHud();
  }

  public selectHorn(id: HornType): void {
    const meta = HORNS.find((h) => h.id === id);
    if (!meta) return;
    const owned = this.save.ownedHorns.includes(id);
    if (!owned) {
      if (this.save.cash < meta.cost) {
        this.showNotification('Yetersiz Kasa', `${meta.label} için ${meta.cost} ₺ gerekli`, 'warn', 2.0);
        this.emitHud();
        return;
      }
      this.save.cash -= meta.cost;
      this.save.ownedHorns.push(id);
      this.audio.playCashChime();
      this.showNotification(`${meta.label} Alındı!`, `-${meta.cost} ₺ • Korna takıldı`, 'bonus', 2.2);
    } else {
      this.showNotification(`${meta.label} Seçildi`, 'Korna güncellendi', 'info', 1.5);
    }
    this.save.horn = id;
    this.audio.playHorn(id);
    persistSave(this.save);
    this.emitHud();
  }

  public claimMission(missionId: string): void {
    const m = this.save.missions.find((x) => x.id === missionId);
    if (!m || m.claimed || m.progress < m.target) return;
    m.claimed = true;
    this.save.cash += m.reward;
    this.save.totalEarnings += m.reward;
    this.audio.playCashChime();
    persistSave(this.save);
    this.showNotification(`Görev Ödülü +${m.reward} ₺`, m.title, 'bonus', 2.4);
    this.emitHud();
  }

  public acceptDispatch(useBargain = false): void {
    if (!this.pendingDispatch || this.activeFare) return;
    const offer = this.pendingDispatch;
    this.pendingDispatch = null;
    this.startFare(offer, useBargain);
  }

  public rejectDispatch(): void {
    this.pendingDispatch = null;
    this.dispatchCooldown = 14;
    this.audio.playClick();
    this.emitHud();
  }

  public pickDialogueOption(optionId: string): void {
    if (!this.activeDialogue || !this.activeFare) return;
    const opt = this.activeDialogue.options.find((o) => o.id === optionId);
    if (!opt) return;
    this.activeFare.mood = clampMood(this.activeFare.mood + opt.moodDelta);
    this.activeFare.dialogueTipBonus += opt.tipDelta;
    this.showSubtitle(this.activeFare.passengerName, opt.reply, '#34D399');
    this.showNotification(`+${opt.tipDelta} ₺ Bahşiş Sözü`, `Keyif ${opt.moodDelta >= 0 ? '+' : ''}${opt.moodDelta}`, 'bonus', 2.0);
    this.audio.playCashChime();
    this.activeDialogue = null;
    this.vibrate(20);
    this.emitHud();
  }

  public triggerContextAction(): void {
    const ctx = this.getContextualAction();
    if (ctx.type === 'pickup' && this.streetPassenger && !this.activeFare) {
      if (this.vehicle.speedKmh > 28) {
        this.showNotification('Önce Yavaşla!', 'Yolcuyu almak için frene bas (< 28 km/h)', 'warn', 1.8);
        this.emitHud();
        return;
      }
      const offer = this.streetPassenger.offer;
      this.clearStreetPassenger();
      this.startFare(offer, false);
    } else if (ctx.type === 'dropoff' && this.activeFare) {
      if (this.vehicle.speedKmh > 28) {
        this.showNotification('Önce Yavaşla!', 'Yolcuyu indirmek için frene bas (< 28 km/h)', 'warn', 1.8);
        this.emitHud();
        return;
      }
      this.finishFare();
    } else if (ctx.type === 'refuel') {
      this.refuelFuelStep();
    }
  }

  public buyEmergencyFuel(): void {
    const cost = 90;
    this.save.cash = Math.max(0, this.save.cash - cost);
    this.vehicle.fuelLiters = this.vehicle.tankCapacity * 0.45;
    this.outOfFuelPrompt = false;
    this.audio.playCashChime();
    this.showNotification('Yol Yardımı Geldi', `-${cost} ₺ • %45 Yakıt`, 'info', 2.5);
    persistSave(this.save);
    this.emitHud();
  }

  public closeReceipt(): void {
    this.receipt = null;
    this.screen = 'playing';
    this.streetSpawnCooldown = 2.0;
    this.dispatchCooldown = 6.0;
    this.spawnStreetPassenger(46);
    this.syncRigVisibility();
    this.emitHud();
  }

  private refuelFuelStep(): void {
    if (this.vehicle.fuelLiters >= this.vehicle.tankCapacity * 0.99) {
      this.refuelProgress = 0;
      return;
    }
    const cost = Math.min(this.save.cash, 45);
    if (cost <= 0) {
      this.showNotification('Yetersiz Kasa', 'Yakıt için para yok!', 'warn', 2.0);
      return;
    }
    this.save.cash -= cost;
    this.vehicle.fuelLiters = this.vehicle.tankCapacity;
    this.audio.playCashChime();
    this.showNotification('Depo Doldu!', `-${cost} ₺ • %100 Yakıt`, 'bonus', 2.2);
    persistSave(this.save);
    this.emitHud();
  }

  private startFare(offer: DispatchOffer, useBargain: boolean): void {
    const taxi = getEffectiveTaxiStats(this.save);
    this.overshotDropoff = false;
    this.activeFare = createActiveFare({
      offer,
      shift: this.save.settings.shift,
      taxi,
      useFixedBargain: useBargain,
      playerWorldZ: this.vehicle.worldZ,
    });
    this.usedDialogueIds.clear();
    this.setRoofStatus('DOLU');
    this.setBackseatPassenger(this.activeFare);
    this.spawnDropoffBeacon();
    this.audio.playTaksimetreBeep();
    this.vibrate(25);
    this.showSubtitle(offer.passengerName, offer.greeting, '#FDE047');
    this.showNotification(
      offer.isVip ? 'VIP Taksimetre Açıldı' : useBargain ? 'Pazarlık Kabul Edildi' : 'Taksimetre Açıldı',
      `Hedef: ${offer.destination} (${offer.distanceMeters}m)`,
      'info',
      2.6,
    );
    this.emitHud();
  }

  private finishFare(): void {
    if (!this.activeFare) return;
    const receipt = computeRideReceipt(this.activeFare);
    this.receipt = receipt;
    this.activeFare = null;
    this.overshotDropoff = false;
    this.activeDialogue = null;
    this.clearDropoffBeacon();
    this.setBackseatPassenger(null);
    this.setRoofStatus('BOŞ');

    this.save.cash += receipt.totalEarned;
    this.save.totalEarnings += receipt.totalEarned;
    this.save.totalRides += 1;
    this.save.ratingSum += receipt.stars;
    this.save.ratingCount += 1;
    const doneCount = applyMissionProgressOnRide(this.save.missions, receipt);
    if (doneCount > 0) {
      this.showNotification('Günlük Görev Tamamlandı!', 'Ödülünü Görevler sekmesinden al', 'bonus', 2.8);
    }
    persistSave(this.save);
    this.audio.playCashChime();
    this.vibrate(40);
    this.screen = 'receipt';
    this.emitHud();
  }

  private spawnStreetPassenger(aheadMeters = 90): void {
    this.clearStreetPassenger();
    const offer = createOffer('street', this.currentDistrictSpec.id, this.save.settings.shift, getEffectiveTaxiStats(this.save));
    const worldZ = this.vehicle.worldZ - aheadMeters;
    const charRig = this.meshes.createVoxelCharacter(offer.colorPalette, false);
    const beacon = this.meshes.createPickupBeacon(false);
    this.scene.add(charRig.root, beacon);
    this.streetPassenger = {
      offer,
      worldZ,
      charRig,
      beacon,
      wavePhase: Math.random() * Math.PI * 2,
    };
  }

  private clearStreetPassenger(): void {
    if (!this.streetPassenger) return;
    this.scene.remove(this.streetPassenger.charRig.root, this.streetPassenger.beacon);
    this.streetPassenger = null;
  }

  private spawnDropoffBeacon(): void {
    this.clearDropoffBeacon();
    this.dropoffBeacon = this.meshes.createPickupBeacon(true);
    this.scene.add(this.dropoffBeacon);
  }

  private clearDropoffBeacon(): void {
    if (!this.dropoffBeacon) return;
    this.scene.remove(this.dropoffBeacon);
    this.dropoffBeacon = null;
  }

  private spawnRadioDispatch(): void {
    if (this.activeFare || this.pendingDispatch || this.screen !== 'playing') return;
    this.pendingDispatch = createOffer(
      'radio',
      this.currentDistrictSpec.id,
      this.save.settings.shift,
      getEffectiveTaxiStats(this.save),
    );
    this.audio.playRadioRing();
    this.vibrate(35);
    this.emitHud();
  }

  private showSubtitle(speaker: string, text: string, color = '#FFFFFF'): void {
    this.activeSubtitle = { speaker, text, color, ttl: 3.6 };
  }

  private showNotification(text: string, subtext: string | undefined, kind: HudNotification['kind'], ttl = 2.4): void {
    this.notification = { id: this.notifSeq++, text, subtext, kind, ttl };
  }

  private getContextualAction(): ContextualAction {
    if (this.activeFare && (this.activeFare.remainingMeters <= 38 || this.overshotDropoff)) {
      return {
        type: 'dropoff',
        label: this.vehicle.speedKmh <= 28 ? 'YOLCUYU İNDİR' : 'YAVAŞLA & İNDİR',
        hint: this.overshotDropoff ? 'Hemen dur!' : this.activeFare.destination,
      };
    }
    if (!this.activeFare && this.streetPassenger) {
      const dist = Math.abs(this.vehicle.worldZ - this.streetPassenger.worldZ);
      if (dist <= 22) {
        return {
          type: 'pickup',
          label: this.vehicle.speedKmh <= 28 ? 'YOLCUYU AL' : 'YAVAŞLA & AL',
          hint: `${this.streetPassenger.offer.destination}`,
        };
      }
    }
    if (this.nearbyFuelMeters !== null && Math.abs(this.nearbyFuelMeters) <= 10 && getFuelPercent(this.vehicle) < 95) {
      return {
        type: 'refuel',
        label: 'YAKIT AL (₺45)',
        hint: `Depo %${getFuelPercent(this.vehicle)}`,
        progress: this.refuelProgress,
      };
    }
    return { type: 'none', label: '' };
  }

  private randomLine(list: string[]): string {
    return list[Math.floor(Math.random() * list.length)];
  }

  // ---- Main Fixed-Timestep Loop ----

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.fpsAccum += rawDt;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 0.5) {
      this.fpsValue = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    if (!this.appPaused) {
      this.update(dt);
      this.render();
    }
  };

  private update(dt: number): void {
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) {
        this.isFlashOn = false;
        this.updateHeadlights();
      }
    }
    if (this.radarFlashAlpha > 0) {
      this.radarFlashAlpha = Math.max(0, this.radarFlashAlpha - dt * 2.4);
    }

    if (this.screen === 'playing') {
      const taxi = getEffectiveTaxiStats(this.save);
      const events = stepVehiclePhysics(
        this.vehicle,
        {
          throttle: this.inputThrottle,
          brake: this.inputBrake,
          steer: this.inputSteer,
          gearMode: this.gearMode,
          laneAssist: this.save.settings.laneAssist,
        },
        taxi,
        dt,
      );

      if (events.gearShift) {
        this.triggerGearShiftAnim(events.gearShift.from, events.gearShift.to, events.gearShift.direction);
      }

      // Update world chunks
      const worldInfo = this.world.update(this.vehicle.worldZ);
      this.isInTunnel = worldInfo.isInTunnel;
      this.nearbyFuelMeters = worldInfo.nearbyFuelMeters;
      this.radarAheadMeters = worldInfo.radarAheadMeters;

      if (worldInfo.district.name !== this.lastDistrictName) {
        this.lastDistrictName = worldInfo.district.name;
        this.currentDistrictSpec = worldInfo.district;
        this.showNotification(worldInfo.district.name, `Hız Limiti: ${worldInfo.district.speedLimit} km/h`, 'info', 2.2);
      }

      // Check radar camera speed limit
      if (worldInfo.crossedRadar) {
        const limit = worldInfo.crossedRadar.radarLimit;
        if (this.vehicle.speedKmh > limit + 5) {
          this.radarFlashAlpha = 0.85;
          this.audio.playRadarFlash();
          this.vibrate(55);
          const fine = 65;
          if (this.activeFare) {
            applyDrivingEventToFare(this.activeFare, 'radar_fine', taxi.comfort, fine);
            this.showSubtitle(this.activeFare.passengerName, this.randomLine(PASSENGER_REACTION_LINES.radarFine), '#FCA5A5');
          } else {
            this.save.cash = Math.max(0, this.save.cash - fine);
            persistSave(this.save);
          }
          this.showNotification(`RADAR CEZASI -${fine} ₺`, `${this.vehicle.speedKmh} km/h (Limit ${limit})`, 'penalty', 2.8);
        }
      }

      // Update traffic & check collisions / near misses
      const trafficRes = this.traffic.update(
        dt,
        this.vehicle.worldZ,
        this.vehicle.lateralX,
        this.vehicle.speedMs,
      );
      if (trafficRes.collided) {
        this.vehicle.speedMs *= 0.48;
        this.vehicle.lateralX = Math.max(-5.2, Math.min(5.2, this.vehicle.lateralX + trafficRes.collisionPushX));
        this.vehicle.worldZ += trafficRes.collisionPushZ;
        this.audio.playCrash();
        this.camSystem.addShake(0.22);
        this.vibrate(70);
        if (this.activeFare) {
          applyDrivingEventToFare(this.activeFare, 'collision', taxi.comfort);
          this.showSubtitle(this.activeFare.passengerName, this.randomLine(PASSENGER_REACTION_LINES.collision), '#F87171');
        }
        this.showNotification('Çarpışma!', 'Yolcu memnuniyeti düştü', 'penalty', 1.8);
      }

      if (trafficRes.nearMissCount > 0) {
        this.makasCombo += trafficRes.nearMissCount;
        this.makasTimer = 4.2;
        if (this.makasCombo > this.save.bestMakasCombo) {
          this.save.bestMakasCombo = this.makasCombo;
        }
        const bonus = 15 + this.makasCombo * 6;
        this.audio.playNearMiss();
        this.vibrate(22);
        applyMissionNearMiss(this.save.missions, trafficRes.nearMissCount);
        if (this.activeFare) {
          applyDrivingEventToFare(this.activeFare, 'makas', taxi.comfort, bonus);
          if (this.activeFare.archetype === 'rush') {
            this.showSubtitle(this.activeFare.passengerName, this.randomLine(PASSENGER_REACTION_LINES.makasRush), '#34D399');
          } else if (this.activeFare.archetype === 'fragile') {
            this.showSubtitle(this.activeFare.passengerName, this.randomLine(PASSENGER_REACTION_LINES.makasScared), '#FCA5A5');
          }
        } else {
          this.save.cash += bonus;
        }
        this.showNotification(`MAKAS x${this.makasCombo}!`, `+${bonus} ₺ Kombo`, 'bonus', 1.8);
      }

      if (this.makasTimer > 0) {
        this.makasTimer -= dt;
        if (this.makasTimer <= 0) this.makasCombo = 0;
      }

      // Mood penalties for hard brake & curb bump
      if (this.hardBrakeCooldown > 0) this.hardBrakeCooldown -= dt;
      if (events.hardBrake && this.hardBrakeCooldown <= 0) {
        this.hardBrakeCooldown = 1.6;
        this.camSystem.addShake(0.08);
        if (this.activeFare) {
          applyDrivingEventToFare(this.activeFare, 'hard_brake', taxi.comfort);
          this.showSubtitle(this.activeFare.passengerName, this.randomLine(PASSENGER_REACTION_LINES.hardBrake), '#FDBA74');
        }
      }
      if (this.curbCooldown > 0) this.curbCooldown -= dt;
      if (events.curbBump && this.curbCooldown <= 0) {
        this.curbCooldown = 1.2;
        this.camSystem.addShake(0.09);
        this.vibrate(28);
        if (this.activeFare) applyDrivingEventToFare(this.activeFare, 'curb_bump', taxi.comfort);
      }

      // Out-of-fuel handling
      this.outOfFuelPrompt = this.vehicle.fuelLiters <= 0.01 && this.vehicle.speedKmh < 2;

      // Update active fare & Taksimetre
      if (this.activeFare) {
        updateActiveFare(this.activeFare, dt, this.vehicle.speedMs, this.vehicle.worldZ);
        if (!this.activeDialogue && shouldTriggerDialogue(this.activeFare)) {
          this.activeDialogue = createDialoguePrompt(this.activeFare, this.usedDialogueIds);
          this.audio.playRadioRing();
          this.emitHud();
        }
        // Overshoot recovery: warn once and let player drop off safely as soon as they stop
        if (this.activeFare.signedRemainingMeters < -38) {
          this.overshotDropoff = true;
          if (!this.activeFare.overshotWarned) {
            this.activeFare.overshotWarned = true;
            this.activeFare.mood = clampMood(this.activeFare.mood - 6);
            this.showSubtitle(this.activeFare.passengerName, 'İneceğimiz yeri geçtik usta! Hemen dur!', '#FCA5A5');
            this.showNotification('Hedefi Geçtin!', 'Hemen durup yolcuyu indir', 'warn', 2.8);
          }
        }
        // Auto-complete dropoff when stopping at destination (or after overshoot)
        if (
          (this.activeFare.remainingMeters <= 18 && this.vehicle.speedKmh <= 8) ||
          (this.overshotDropoff && this.vehicle.speedKmh <= 12)
        ) {
          this.finishFare();
        }
      } else {
        // Spawn street waving passenger & radio dispatch offers
        if (!this.streetPassenger) {
          this.streetSpawnCooldown -= dt;
          if (this.streetSpawnCooldown <= 0) {
            this.spawnStreetPassenger(95 + Math.random() * 55);
            this.streetSpawnCooldown = 10;
          }
        } else {
          const distToPassenger = Math.abs(this.vehicle.worldZ - this.streetPassenger.worldZ);
          if (distToPassenger <= 16 && this.vehicle.speedKmh <= 12) {
            // Effortless auto-pickup when stopping beside street passenger
            const offer = this.streetPassenger.offer;
            this.clearStreetPassenger();
            this.startFare(offer, false);
          } else if (this.vehicle.worldZ < this.streetPassenger.worldZ - 26) {
            this.clearStreetPassenger();
            this.streetSpawnCooldown = 5;
          }
        }

        if (!this.pendingDispatch && !this.activeFare) {
          this.dispatchCooldown -= dt;
          if (this.dispatchCooldown <= 0) {
            this.spawnRadioDispatch();
            this.dispatchCooldown = 16 + Math.random() * 8;
          }
        }
      }

      // Update pending dispatch countdown
      if (this.pendingDispatch) {
        this.pendingDispatch.remainingSec -= dt;
        if (this.pendingDispatch.remainingSec <= 0) {
          this.pendingDispatch = null;
          this.dispatchCooldown = 14;
        }
      }

      // Update dialogue timeout
      if (this.activeDialogue) {
        this.activeDialogue.remaining -= dt;
        if (this.activeDialogue.remaining <= 0) {
          this.activeDialogue = null;
        }
      }

      // Position street passenger & dropoff beacon relative to player Z
      const pCurve = roadCurveX(this.vehicle.worldZ);
      if (this.streetPassenger) {
        const sp = this.streetPassenger;
        sp.wavePhase += dt * 7;
        const relZ = sp.worldZ - this.vehicle.worldZ;
        const cx = roadCurveX(sp.worldZ) - pCurve;
        sp.charRig.root.position.set(cx + CURB_X + 1.0, 0.2, relZ);
        sp.charRig.root.rotation.y = -Math.PI / 2 + Math.atan(roadCurveSlope(sp.worldZ));
        sp.charRig.rightArmPivot.rotation.z = 2.4 + Math.sin(sp.wavePhase) * 0.45;
        sp.beacon.position.set(cx + 3.6, 0, relZ);
      }

      if (this.dropoffBeacon && this.activeFare) {
        const relZ = this.activeFare.dropoffWorldZ - this.vehicle.worldZ;
        const cx = roadCurveX(this.activeFare.dropoffWorldZ) - pCurve;
        this.dropoffBeacon.position.set(cx + 3.6, 0, relZ);
        this.dropoffBeacon.rotation.y += dt * 1.4;
      }

      // Update exterior taxi rig & wheels
      this.exteriorRig.root.position.set(this.vehicle.lateralX, 0, 0);
      this.exteriorRig.root.rotation.y = this.vehicle.yawOffset;
      this.exteriorRig.bodyGroup.rotation.set(this.vehicle.pitch, 0, this.vehicle.roll);
      for (const w of this.exteriorRig.wheels) w.rotation.x = -this.vehicle.wheelSpin;

      // Update cockpit steering wheel, properly pivoted analog needles, ornament pendulum, and 3D automatic gear shift animation
      this.cockpitRig.steeringPivot.rotation.z = -this.vehicle.steeringAngle * 1.25;
      this.cockpitRig.speedNeedlePivot.rotation.z = 2.2 - (this.vehicle.speedKmh / 180) * 4.2;
      this.cockpitRig.rpmNeedlePivot.rotation.z = 2.2 - (this.vehicle.rpm / 6500) * 4.2;
      const targetPend = this.vehicle.steeringAngle * 0.35;
      this.pendulumVel += (targetPend - this.pendulumAngle) * 18 * dt;
      this.pendulumVel *= 0.88;
      this.pendulumAngle += this.pendulumVel * dt;
      this.cockpitRig.ornamentPivot.rotation.z = this.pendulumAngle;
      this.updateCockpitGearAnim(dt);

      // Update live 3D Taksimetre screen canvas (throttled internally)
      this.textures.updateTaksimetre(
        this.activeFare?.meteredFare ?? 0,
        this.activeFare ? 'DOLU' : 'BOŞ',
        TARIFF_CONFIG[this.save.settings.shift].label,
      );

      this.updateHeadlights();
      this.audio.updateEngine(
        this.vehicle.rpm,
        this.inputThrottle,
        true,
        taxi.hasTurbo,
        this.isInTunnel,
        this.vehicle.shiftCutTimer > 0,
      );
    } else {
      this.audio.updateEngine(0, 0, false, false, false, false);
    }

    // Subtitles & Notifications decay
    if (this.activeSubtitle) {
      this.activeSubtitle.ttl -= dt;
      if (this.activeSubtitle.ttl <= 0) this.activeSubtitle = null;
    }
    if (this.notification) {
      this.notification.ttl -= dt;
      if (this.notification.ttl <= 0) this.notification = null;
    }

    const camModeForUpdate =
      this.screen === 'menu' || this.screen === 'missions' || this.screen === 'settings'
        ? 'menu'
        : this.screen === 'garage'
          ? 'garage'
          : 'playing';

    this.camSystem.updateMainCamera(
      dt,
      camModeForUpdate,
      this.save.settings.cameraMode,
      this.vehicle,
      this.glanceInput,
      this.cockpitRig,
      this.exteriorRig.root,
    );

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.065) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateCockpitGearAnim(dt: number): void {
    if (!this.cockpitRig) return;

    if (this.shiftAnimTimer > 0 && !this.shiftAnimHold) {
      this.shiftAnimTimer = Math.max(0, this.shiftAnimTimer - dt);
    }

    const progress =
      this.shiftAnimTimer > 0 ? 1 - this.shiftAnimTimer / this.shiftAnimDuration : 0;

    // 3-phase smooth curve: reach -> hold/push -> return to steering wheel
    let reach = 0;
    if (this.shiftAnimTimer > 0) {
      if (progress < 0.28) {
        const t = progress / 0.28;
        reach = t * t * (3 - 2 * t);
      } else if (progress < 0.64) {
        reach = 1;
      } else {
        const t = (1 - progress) / 0.36;
        reach = t * t * (3 - 2 * t);
      }
    }

    // Target automatic gear lever detent angle
    const targetLever =
      this.gearMode === 'R'
        ? -0.34
        : this.vehicle.gearIndex <= 0
          ? 0.0
          : 0.14 + this.vehicle.gearIndex * 0.045;
    // Extra brisk flick during the middle shift phase
    const shiftKick =
      this.shiftAnimTimer > 0 && progress >= 0.28 && progress <= 0.64
        ? Math.sin(((progress - 0.28) / 0.36) * Math.PI) *
          (this.lastGearShift?.direction === 'up' ? 0.16 : -0.14)
        : 0;
    this.leverAngle += (targetLever + shiftKick - this.leverAngle) * Math.min(1, Math.max(0.22, dt * 16));
    this.cockpitRig.gearLeverPivot.rotation.x = this.leverAngle;
    this.cockpitRig.gearKnobMat.emissiveIntensity = 0.12 + reach * 0.95;

    // Steering wheel 3 o'clock grip in cockpit local coordinates
    this.tmpWheelHandPos.set(0.175, 0.02, 0.02);
    this.tmpWheelHandPos.applyEuler(this.cockpitRig.steeringPivot.rotation);
    this.tmpWheelHandPos.add(this.cockpitRig.steeringPivot.position);

    // Live 3D gear knob position in cockpit local coordinates (console at 0.02, 0.99, -0.46)
    this.tmpKnobPos.set(0.02, 1.155, -0.46 + Math.sin(this.leverAngle) * 0.18);

    // Blend driver right hand smoothly from wheel -> gear knob -> wheel
    this.cockpitRig.rightHandGroup.position.lerpVectors(this.tmpWheelHandPos, this.tmpKnobPos, reach);

    // Connect forearm mesh cleanly from shoulder to right hand in local cockpit space
    this.tmpArmMid.addVectors(this.tmpShoulderPos, this.cockpitRig.rightHandGroup.position).multiplyScalar(0.5);
    const dirVec = this.tmpKnobPos.copy(this.cockpitRig.rightHandGroup.position).sub(this.tmpShoulderPos);
    const armLen = dirVec.length();
    this.cockpitRig.rightArmMesh.position.copy(this.tmpArmMid);
    this.cockpitRig.rightArmMesh.scale.set(0.078, 0.078, Math.max(0.18, armLen));
    if (armLen > 0.001) {
      dirVec.divideScalar(armLen);
      this.cockpitRig.rightArmMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dirVec);
    }
  }

  private render(): void {
    const isCockpitPlaying =
      (this.screen === 'playing' || this.screen === 'paused' || this.screen === 'receipt') &&
      this.save.settings.cameraMode === 'cockpit';
    if (isCockpitPlaying) {
      this.camSystem.renderMirrors(this.renderer, this.scene, this.cockpitRig, this.vehicle, this.save.settings.quality);
    }
    this.renderer.render(this.scene, this.camSystem.mainCamera);
  }

  private emitHud(): void {
    const shiftProgress =
      this.shiftAnimTimer > 0 ? 1 - this.shiftAnimTimer / this.shiftAnimDuration : 0;
    this.onHudUpdate({
      screen: this.screen,
      speedKmh: this.vehicle.speedKmh,
      rpm: this.vehicle.rpm,
      rpmRatio: Math.max(0, Math.min(1, (this.vehicle.rpm - 700) / 5300)),
      displayGear: this.vehicle.displayGear,
      gearMode: this.gearMode,
      lastGearShift: this.lastGearShift ? { ...this.lastGearShift } : null,
      shiftAnimProgress: shiftProgress,
      fuelPct: getFuelPercent(this.vehicle),
      cash: Math.round(this.save.cash),
      avgRating: getAverageRating(this.save),
      rankTitle: getRankForEarnings(this.save.totalEarnings).title,
      shift: this.save.settings.shift,
      district: this.currentDistrictSpec,
      cameraMode: this.save.settings.cameraMode,
      isBraking: this.vehicle.isBraking,
      isFlashOn: this.isFlashOn,
      isInTunnel: this.isInTunnel,
      steeringAngle: this.vehicle.steeringAngle,
      makasCombo: this.makasCombo,
      makasTimer: this.makasTimer,
      speedLimit: this.currentDistrictSpec.speedLimit,
      radarAheadMeters: this.radarAheadMeters,
      radarFlashAlpha: this.radarFlashAlpha,
      fare: this.activeFare ? { ...this.activeFare } : null,
      overshotDropoff: this.overshotDropoff,
      pendingDispatch: this.pendingDispatch ? { ...this.pendingDispatch } : null,
      activeDialogue: this.activeDialogue ? { ...this.activeDialogue } : null,
      activeSubtitle: this.activeSubtitle ? { ...this.activeSubtitle } : null,
      notification: this.notification ? { ...this.notification } : null,
      contextAction: this.getContextualAction(),
      receipt: this.receipt,
      missions: this.save.missions.map((m) => ({ ...m })),
      save: this.save,
      isLowFuel: getFuelPercent(this.vehicle) <= 22,
      outOfFuelPrompt: this.outOfFuelPrompt,
      fps: this.fpsValue,
    });
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.audio.dispose();
    this.camSystem.dispose();
    this.world.dispose();
    this.traffic.dispose();
    this.meshes.dispose();
    this.textures.dispose();
    this.renderer.dispose();
  }
}
