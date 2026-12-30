import {
  ARCHETYPE_INFO,
  HORNS,
  ORNAMENTS,
  SHIFT_META,
  TARIFF_CONFIG,
  TAXI_MODELS,
  UPGRADE_META,
} from '../data/catalog';
import type { GameEngine } from '../engine/GameEngine';
import type {
  HudSnapshot,
  QualityLevel,
  ShiftTime,
  UpgradeKey,
} from '../types/game';

type GarageTab = 'taxis' | 'upgrades' | 'style';

type PxIconName =
  | 'cash'
  | 'star'
  | 'rank'
  | 'fuel'
  | 'cam'
  | 'pause'
  | 'horn'
  | 'flash'
  | 'gear'
  | 'gas'
  | 'brake'
  | 'left'
  | 'right'
  | 'play'
  | 'garage'
  | 'trophy'
  | 'settings'
  | 'sound'
  | 'mute'
  | 'radio'
  | 'chat'
  | 'door'
  | 'radar'
  | 'flame'
  | 'receipt'
  | 'back'
  | 'refresh'
  | 'home'
  | 'sun'
  | 'sunset'
  | 'moon'
  | 'center'
  | 'plate'
  | 'check';

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (ch) =>
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;',
  );
}

/** Crisp 12x12 pixel-art inline SVG icon (no blurred unicode emojis). */
function pxIcon(name: PxIconName, size = 14): string {
  const s = (paths: string) =>
    `<svg class="pixel-icon" width="${size}" height="${size}" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${paths}</svg>`;

  switch (name) {
    case 'cash':
      return s(
        '<rect x="1" y="3" width="10" height="6" fill="#09090b"/><rect x="2" y="4" width="8" height="4" fill="#22c55e"/><rect x="5" y="4" width="2" height="4" fill="#facc15"/><rect x="3" y="5" width="1" height="2" fill="#86efac"/><rect x="8" y="5" width="1" height="2" fill="#86efac"/>',
      );
    case 'star':
      return s(
        '<rect x="5" y="1" width="2" height="2" fill="#facc15"/><rect x="4" y="3" width="4" height="2" fill="#facc15"/><rect x="1" y="4" width="10" height="2" fill="#facc15"/><rect x="2" y="6" width="8" height="2" fill="#eab308"/><rect x="3" y="8" width="2" height="2" fill="#eab308"/><rect x="7" y="8" width="2" height="2" fill="#eab308"/><rect x="2" y="10" width="2" height="1" fill="#ca8a04"/><rect x="8" y="10" width="2" height="1" fill="#ca8a04"/><rect x="5" y="3" width="1" height="2" fill="#fef08a"/>',
      );
    case 'rank':
      return s(
        '<rect x="3" y="1" width="6" height="3" fill="#0284c7"/><rect x="4" y="1" width="4" height="3" fill="#38bdf8"/><rect x="3" y="4" width="6" height="6" fill="#eab308"/><rect x="4" y="5" width="4" height="4" fill="#facc15"/><rect x="5" y="6" width="2" height="2" fill="#fef08a"/><rect x="4" y="10" width="4" height="1" fill="#a16207"/>',
      );
    case 'fuel':
      return s(
        '<rect x="2" y="2" width="6" height="9" fill="#09090b"/><rect x="3" y="3" width="4" height="7" fill="#ef4444"/><rect x="3" y="3" width="4" height="3" fill="#e0f2fe"/><rect x="8" y="4" width="2" height="1" fill="#94a3b8"/><rect x="9" y="4" width="1" height="5" fill="#94a3b8"/><rect x="8" y="8" width="2" height="1" fill="#94a3b8"/><rect x="2" y="10" width="7" height="1" fill="#cbd5e1"/>',
      );
    case 'cam':
      return s(
        '<rect x="4" y="2" width="4" height="2" fill="#cbd5e1"/><rect x="1" y="4" width="10" height="6" fill="#09090b"/><rect x="2" y="5" width="8" height="4" fill="#facc15"/><rect x="4" y="5" width="4" height="4" fill="#0f172a"/><rect x="5" y="6" width="2" height="2" fill="#38bdf8"/><rect x="8" y="5" width="1" height="1" fill="#ef4444"/>',
      );
    case 'pause':
      return s(
        '<rect x="2" y="2" width="3" height="8" fill="#f8fafc"/><rect x="7" y="2" width="3" height="8" fill="#f8fafc"/><rect x="2" y="9" width="3" height="1" fill="#94a3b8"/><rect x="7" y="9" width="3" height="1" fill="#94a3b8"/>',
      );
    case 'horn':
      return s(
        '<rect x="2" y="5" width="3" height="3" fill="#facc15"/><rect x="5" y="4" width="2" height="5" fill="#facc15"/><rect x="7" y="2" width="2" height="9" fill="#eab308"/><rect x="10" y="3" width="1" height="2" fill="#fef08a"/><rect x="10" y="7" width="1" height="2" fill="#fef08a"/>',
      );
    case 'flash':
      return s(
        '<rect x="4" y="1" width="4" height="2" fill="#fef08a"/><rect x="3" y="3" width="6" height="4" fill="#facc15"/><rect x="4" y="7" width="4" height="2" fill="#94a3b8"/><rect x="5" y="9" width="2" height="2" fill="#64748b"/><rect x="1" y="4" width="1" height="1" fill="#fef08a"/><rect x="10" y="4" width="1" height="1" fill="#fef08a"/>',
      );
    case 'gear':
      return s(
        '<rect x="5" y="1" width="2" height="3" fill="#facc15"/><rect x="4" y="2" width="4" height="2" fill="#eab308"/><rect x="5" y="4" width="2" height="5" fill="#e2e8f0"/><rect x="2" y="8" width="8" height="3" fill="#334155"/><rect x="3" y="9" width="6" height="1" fill="#64748b"/>',
      );
    case 'gas':
      return s(
        '<rect x="5" y="2" width="2" height="2" fill="#fef08a"/><rect x="3" y="4" width="6" height="2" fill="#fef08a"/><rect x="1" y="6" width="10" height="3" fill="#f8fafc"/>',
      );
    case 'brake':
      return s(
        '<rect x="1" y="3" width="10" height="3" fill="#f8fafc"/><rect x="3" y="6" width="6" height="2" fill="#fca5a5"/><rect x="5" y="8" width="2" height="2" fill="#fca5a5"/>',
      );
    case 'left':
      return s(
        '<rect x="6" y="2" width="2" height="8" fill="#f8fafc"/><rect x="4" y="3" width="2" height="6" fill="#f8fafc"/><rect x="2" y="5" width="2" height="2" fill="#facc15"/>',
      );
    case 'right':
      return s(
        '<rect x="4" y="2" width="2" height="8" fill="#f8fafc"/><rect x="6" y="3" width="2" height="6" fill="#f8fafc"/><rect x="8" y="5" width="2" height="2" fill="#facc15"/>',
      );
    case 'play':
      return s(
        '<rect x="3" y="2" width="2" height="8" fill="currentColor"/><rect x="5" y="3" width="2" height="6" fill="currentColor"/><rect x="7" y="4" width="2" height="4" fill="currentColor"/><rect x="9" y="5" width="1" height="2" fill="currentColor"/>',
      );
    case 'garage':
      return s(
        '<rect x="4" y="2" width="4" height="2" fill="#fef08a"/><rect x="2" y="4" width="8" height="4" fill="#facc15"/><rect x="3" y="5" width="6" height="2" fill="#38bdf8"/><rect x="1" y="7" width="10" height="2" fill="#eab308"/><rect x="2" y="9" width="2" height="2" fill="#09090b"/><rect x="8" y="9" width="2" height="2" fill="#09090b"/>',
      );
    case 'trophy':
      return s(
        '<rect x="2" y="2" width="8" height="4" fill="#facc15"/><rect x="1" y="2" width="1" height="2" fill="#eab308"/><rect x="10" y="2" width="1" height="2" fill="#eab308"/><rect x="3" y="6" width="6" height="2" fill="#eab308"/><rect x="5" y="8" width="2" height="2" fill="#facc15"/><rect x="3" y="10" width="6" height="1" fill="#a16207"/>',
      );
    case 'settings':
      return s(
        '<rect x="5" y="1" width="2" height="10" fill="#cbd5e1"/><rect x="1" y="5" width="10" height="2" fill="#cbd5e1"/><rect x="2" y="2" width="8" height="8" fill="#64748b"/><rect x="4" y="4" width="4" height="4" fill="#0f172a"/><rect x="5" y="5" width="2" height="2" fill="#facc15"/>',
      );
    case 'sound':
      return s(
        '<rect x="2" y="4" width="2" height="4" fill="#f8fafc"/><rect x="4" y="3" width="2" height="6" fill="#e2e8f0"/><rect x="6" y="2" width="1" height="8" fill="#cbd5e1"/><rect x="8" y="4" width="1" height="4" fill="#22c55e"/><rect x="10" y="2" width="1" height="8" fill="#4ade80"/>',
      );
    case 'mute':
      return s(
        '<rect x="2" y="4" width="2" height="4" fill="#94a3b8"/><rect x="4" y="3" width="2" height="6" fill="#64748b"/><rect x="7" y="4" width="1" height="1" fill="#ef4444"/><rect x="8" y="5" width="1" height="2" fill="#ef4444"/><rect x="9" y="4" width="1" height="1" fill="#ef4444"/><rect x="7" y="7" width="1" height="1" fill="#ef4444"/><rect x="9" y="7" width="1" height="1" fill="#ef4444"/>',
      );
    case 'radio':
      return s(
        '<rect x="8" y="1" width="1" height="3" fill="#facc15"/><rect x="2" y="4" width="8" height="7" fill="#09090b"/><rect x="3" y="5" width="6" height="5" fill="#475569"/><rect x="4" y="6" width="4" height="2" fill="#38bdf8"/><rect x="4" y="9" width="1" height="1" fill="#22c55e"/><rect x="7" y="9" width="1" height="1" fill="#ef4444"/>',
      );
    case 'chat':
      return s(
        '<rect x="1" y="2" width="10" height="7" fill="#38bdf8"/><rect x="2" y="3" width="8" height="5" fill="#e0f2fe"/><rect x="3" y="9" width="2" height="2" fill="#38bdf8"/><rect x="3" y="5" width="1" height="1" fill="#0284c7"/><rect x="5" y="5" width="2" height="1" fill="#0284c7"/><rect x="8" y="5" width="1" height="1" fill="#0284c7"/>',
      );
    case 'door':
      return s(
        '<rect x="2" y="1" width="8" height="10" fill="#09090b"/><rect x="3" y="2" width="6" height="8" fill="#eab308"/><rect x="4" y="3" width="4" height="3" fill="#38bdf8"/><rect x="7" y="7" width="1" height="1" fill="#09090b"/>',
      );
    case 'radar':
      return s(
        '<rect x="4" y="2" width="4" height="2" fill="#facc15"/><rect x="2" y="4" width="8" height="6" fill="#09090b"/><rect x="3" y="5" width="6" height="4" fill="#ef4444"/><rect x="5" y="6" width="2" height="2" fill="#fef08a"/>',
      );
    case 'flame':
      return s(
        '<rect x="5" y="1" width="2" height="2" fill="#fef08a"/><rect x="4" y="3" width="4" height="3" fill="#f97316"/><rect x="2" y="5" width="8" height="4" fill="#ef4444"/><rect x="4" y="6" width="4" height="3" fill="#facc15"/><rect x="3" y="9" width="6" height="2" fill="#f97316"/>',
      );
    case 'receipt':
      return s(
        '<rect x="2" y="1" width="8" height="10" fill="#f8fafc"/><rect x="3" y="3" width="6" height="1" fill="#0f172a"/><rect x="3" y="5" width="4" height="1" fill="#64748b"/><rect x="3" y="7" width="6" height="1" fill="#22c55e"/><rect x="3" y="9" width="3" height="1" fill="#0f172a"/>',
      );
    case 'back':
      return s(
        '<rect x="4" y="3" width="2" height="6" fill="#f8fafc"/><rect x="2" y="5" width="2" height="2" fill="#f8fafc"/><rect x="6" y="5" width="4" height="2" fill="#cbd5e1"/>',
      );
    case 'refresh':
      return s(
        '<rect x="3" y="2" width="6" height="2" fill="#facc15"/><rect x="2" y="4" width="2" height="4" fill="#facc15"/><rect x="8" y="4" width="2" height="4" fill="#eab308"/><rect x="3" y="8" width="6" height="2" fill="#eab308"/>',
      );
    case 'home':
      return s(
        '<rect x="5" y="1" width="2" height="2" fill="#ef4444"/><rect x="3" y="3" width="6" height="2" fill="#ef4444"/><rect x="1" y="5" width="10" height="1" fill="#b91c1c"/><rect x="2" y="6" width="8" height="5" fill="#f8fafc"/><rect x="5" y="8" width="2" height="3" fill="#0284c7"/>',
      );
    case 'sun':
      return s(
        '<rect x="4" y="4" width="4" height="4" fill="#facc15"/><rect x="5" y="1" width="2" height="2" fill="#fef08a"/><rect x="5" y="9" width="2" height="2" fill="#fef08a"/><rect x="1" y="5" width="2" height="2" fill="#fef08a"/><rect x="9" y="5" width="2" height="2" fill="#fef08a"/>',
      );
    case 'sunset':
      return s(
        '<rect x="3" y="4" width="6" height="4" fill="#f97316"/><rect x="4" y="2" width="4" height="2" fill="#facc15"/><rect x="1" y="8" width="10" height="2" fill="#7c2d12"/><rect x="2" y="9" width="8" height="1" fill="#fb923c"/>',
      );
    case 'moon':
      return s(
        '<rect x="4" y="2" width="4" height="8" fill="#fef08a"/><rect x="3" y="3" width="2" height="6" fill="#fde047"/><rect x="6" y="3" width="3" height="6" fill="#0f172a"/><rect x="8" y="2" width="1" height="1" fill="#e0f2fe"/>',
      );
    case 'center':
      return s(
        '<rect x="5" y="1" width="2" height="2" fill="#facc15"/><rect x="5" y="9" width="2" height="2" fill="#facc15"/><rect x="1" y="5" width="2" height="2" fill="#facc15"/><rect x="9" y="5" width="2" height="2" fill="#facc15"/><rect x="3" y="3" width="6" height="1" fill="#fef08a"/><rect x="3" y="8" width="6" height="1" fill="#fef08a"/><rect x="3" y="3" width="1" height="6" fill="#fef08a"/><rect x="8" y="3" width="1" height="6" fill="#fef08a"/><rect x="5" y="5" width="2" height="2" fill="#22d3ee"/>',
      );
    case 'plate':
      return s(
        '<rect x="1" y="3" width="10" height="6" fill="#f8fafc"/><rect x="1" y="3" width="2" height="6" fill="#0284c7"/><rect x="4" y="5" width="6" height="2" fill="#0f172a"/>',
      );
    case 'check':
      return s(
        '<rect x="9" y="3" width="2" height="2" fill="#4ade80"/><rect x="7" y="5" width="2" height="2" fill="#4ade80"/><rect x="5" y="7" width="2" height="2" fill="#22c55e"/><rect x="3" y="6" width="2" height="2" fill="#22c55e"/><rect x="1" y="4" width="2" height="2" fill="#22c55e"/>',
      );
  }
}

export class HudController {
  private garageTab: GarageTab = 'taxis';
  private lastScreenKey = '';
  private lastAlertsKey = '';
  private lastDispatchId = '';
  private lastDialogueId = '';
  private lastContextKey = '';
  private handledDispatchId = '';
  private handledDialogueId = '';
  private lastShiftSeq = -1;
  private latestSnapshot: HudSnapshot | null = null;

  // Persistent multi-touch pointer IDs so steering + gas + brake + free-look work concurrently
  private wheelPointerId: number | null = null;
  private wheelCenterX = 0;
  private lookPointerId: number | null = null;
  private lastLookX = 0;
  private lastLookY = 0;
  private lastLookTapMs = 0;
  private gasPointers = new Set<number>();
  private brakePointers = new Set<number>();
  private btnLeftPointers = new Set<number>();
  private btnRightPointers = new Set<number>();
  private keyState = new Set<string>();

  // Separate persistent layers: active touch controls, dispatch card, and dialogue card NEVER wipe each other!
  private controlsLayerEl: HTMLDivElement;
  private alertsLayerEl: HTMLDivElement;
  private dispatchHostEl: HTMLDivElement;
  private dialogueHostEl: HTMLDivElement;
  private contextHostEl: HTMLDivElement;
  private globalToastEl: HTMLDivElement;
  private radarFlashEl: HTMLDivElement;
  private lastToastId = -1;

  // Fast-updated refs inside persistent playing HUD
  private cockpitLookPadEl: HTMLElement | null = null;
  private lookResetBtnEl: HTMLButtonElement | null = null;
  private wheelPadEl: HTMLElement | null = null;
  private wheelSvgEl: SVGSVGElement | null = null;
  private speedValEl: HTMLElement | null = null;
  private rpmValEl: HTMLElement | null = null;
  private rpmFillEl: HTMLElement | null = null;
  private gearBadgeEl: HTMLElement | null = null;
  private gearNumEl: HTMLElement | null = null;
  private gearArrowEl: HTMLElement | null = null;
  private gearModeR: HTMLElement | null = null;
  private gearModeN: HTMLElement | null = null;
  private gearModeD: HTMLElement | null = null;
  private fuelFillEl: HTMLElement | null = null;
  private fuelTextEl: HTMLElement | null = null;
  private cashValEl: HTMLElement | null = null;
  private ratingValEl: HTMLElement | null = null;
  private leftCtxPillEl: HTMLElement | null = null;
  private meterBoxEl: HTMLElement | null = null;
  private meterStatusEl: HTMLElement | null = null;
  private meterAmountEl: HTMLElement | null = null;
  private meterMetaEl: HTMLElement | null = null;
  private gearToggleBtnEl: HTMLButtonElement | null = null;
  private camToggleBtnEl: HTMLButtonElement | null = null;
  private dispSecEl: HTMLElement | null = null;
  private dispFillEl: HTMLElement | null = null;
  private dlgFillEl: HTMLElement | null = null;
  private boardingFillEl: HTMLElement | null = null;

  constructor(
    private root: HTMLElement,
    private engine: GameEngine,
  ) {
    this.controlsLayerEl = document.createElement('div');
    this.alertsLayerEl = document.createElement('div');
    this.dispatchHostEl = document.createElement('div');
    this.dialogueHostEl = document.createElement('div');
    this.contextHostEl = document.createElement('div');
    this.globalToastEl = document.createElement('div');
    this.globalToastEl.className = 'global-toast-host';

    this.radarFlashEl = document.createElement('div');
    this.radarFlashEl.className = 'radar-flash';
    this.radarFlashEl.style.opacity = '0';

    this.root.appendChild(this.controlsLayerEl);
    this.root.appendChild(this.alertsLayerEl);
    this.root.appendChild(this.dispatchHostEl);
    this.root.appendChild(this.dialogueHostEl);
    this.root.appendChild(this.contextHostEl);
    this.root.appendChild(this.globalToastEl);
    this.root.appendChild(this.radarFlashEl);

    this.bindGlobalKeyboard();
    this.bindRootPointerFallbacks();
  }

  private bindGlobalKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      this.keyState.add(e.code);
      if (e.code === 'KeyC') this.engine.toggleCamera();
      if (e.code === 'KeyH') this.engine.honk();
      if (e.code === 'KeyF') this.engine.flashLights();
      if (e.code === 'KeyR') this.engine.toggleGear();
      if (e.code === 'KeyE' || e.code === 'Space') this.engine.triggerContextAction();
      if (this.latestSnapshot?.screen === 'playing' && this.latestSnapshot.cameraMode === 'cockpit') {
        if (e.code === 'KeyQ') this.engine.addCockpitLookDelta(-0.18, 0);
        if (e.code === 'KeyX') this.engine.addCockpitLookDelta(0.18, 0);
        if (e.code === 'KeyV') this.engine.resetCockpitLook();
      }
      if (e.code === 'Escape' && window.onAndroidBack) window.onAndroidBack();
      this.syncInputsFromKeys();
    });

    window.addEventListener('keyup', (e) => {
      this.keyState.delete(e.code);
      this.syncInputsFromKeys();
    });
  }

  private syncInputsFromKeys(): void {
    if (this.latestSnapshot?.screen !== 'playing') return;
    if (this.gasPointers.size === 0) {
      const g = this.keyState.has('KeyW') || this.keyState.has('ArrowUp') ? 1 : 0;
      this.engine.setThrottle(g);
    }
    if (this.brakePointers.size === 0) {
      const b = this.keyState.has('KeyS') || this.keyState.has('ArrowDown') ? 1 : 0;
      this.engine.setBrake(b);
    }
    if (this.wheelPointerId === null && this.btnLeftPointers.size === 0 && this.btnRightPointers.size === 0) {
      const l = this.keyState.has('KeyA') || this.keyState.has('ArrowLeft') ? -1 : 0;
      const r = this.keyState.has('KeyD') || this.keyState.has('ArrowRight') ? 1 : 0;
      this.engine.setSteer(l + r);
    }
  }

  private bindRootPointerFallbacks(): void {
    const endPointer = (e: PointerEvent) => {
      if (this.wheelPointerId === e.pointerId) {
        this.wheelPointerId = null;
        this.wheelPadEl?.classList.remove('active');
        this.engine.setSteer(0);
      }
      if (this.lookPointerId === e.pointerId) {
        this.lookPointerId = null;
        this.engine.setLookDragging(false);
      }
      if (this.gasPointers.delete(e.pointerId)) {
        if (this.gasPointers.size === 0) {
          this.controlsLayerEl.querySelector('#btn-gas')?.classList.remove('active');
          this.engine.setThrottle(0);
        }
      }
      if (this.brakePointers.delete(e.pointerId)) {
        if (this.brakePointers.size === 0) {
          this.controlsLayerEl.querySelector('#btn-brake')?.classList.remove('active');
          this.engine.setBrake(0);
        }
      }
      const leftRemoved = this.btnLeftPointers.delete(e.pointerId);
      const rightRemoved = this.btnRightPointers.delete(e.pointerId);
      if (leftRemoved || rightRemoved) {
        if (this.btnLeftPointers.size === 0) {
          this.controlsLayerEl.querySelector('#btn-steer-l')?.classList.remove('active');
        }
        if (this.btnRightPointers.size === 0) {
          this.controlsLayerEl.querySelector('#btn-steer-r')?.classList.remove('active');
        }
        const s = (this.btnRightPointers.size > 0 ? 1 : 0) - (this.btnLeftPointers.size > 0 ? 1 : 0);
        this.engine.setSteer(s);
      }
    };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
    window.addEventListener('pointermove', (e) => {
      if (this.wheelPointerId === e.pointerId) {
        const delta = e.clientX - this.wheelCenterX;
        const normalized = Math.max(-1, Math.min(1, delta / 68));
        this.engine.setSteer(normalized);
      }
      if (this.lookPointerId === e.pointerId) {
        const dx = e.clientX - this.lastLookX;
        const dy = e.clientY - this.lastLookY;
        this.lastLookX = e.clientX;
        this.lastLookY = e.clientY;
        this.engine.addCockpitLookDelta(dx * 0.0085, -dy * 0.0065);
      }
    });
  }

  private clearActivePointers(): void {
    this.wheelPointerId = null;
    this.lookPointerId = null;
    this.wheelPadEl?.classList.remove('active');
    this.gasPointers.clear();
    this.brakePointers.clear();
    this.btnLeftPointers.clear();
    this.btnRightPointers.clear();
  }

  private clearPlayingDynamicHosts(): void {
    this.lastAlertsKey = '';
    this.lastDispatchId = '';
    this.lastDialogueId = '';
    this.lastContextKey = '';
    this.dispSecEl = null;
    this.dispFillEl = null;
    this.dlgFillEl = null;
    this.boardingFillEl = null;
    this.alertsLayerEl.innerHTML = '';
    this.dispatchHostEl.innerHTML = '';
    this.dialogueHostEl.innerHTML = '';
    this.contextHostEl.innerHTML = '';
  }

  public update(snap: HudSnapshot): void {
    this.latestSnapshot = snap;
    this.radarFlashEl.style.opacity = String(snap.radarFlashAlpha);

    // Avoid destroying the plate text input while the player is typing
    const isEditingPlate = document.activeElement?.id === 'plate-input' && snap.screen === 'garage';

    // 1. Primary screen / persistent controls layer key (cameraMode excluded so IC/DIS never drops held pedals!)
    const screenKey =
      snap.screen === 'playing'
        ? `playing|${snap.save.settings.steerMode}`
        : [
            snap.screen,
            snap.screen === 'garage' ? this.garageTab : '',
            snap.save.selectedTaxi,
            snap.save.ownedTaxis.length,
            snap.save.ownedOrnaments.join(','),
            snap.save.ownedHorns.join(','),
            snap.save.ornament,
            snap.save.horn,
            snap.save.plateText,
            snap.save.settings.steerMode,
            snap.save.settings.cameraMode,
            snap.save.settings.shift,
            snap.save.settings.quality,
            snap.save.settings.laneAssist,
            snap.save.settings.muted,
            snap.save.settings.haptics,
            snap.screen === 'missions' ? snap.missions.map((m) => `${m.progress}:${m.claimed}`).join(',') : '',
            snap.screen === 'garage' ? `${snap.cash}:${JSON.stringify(snap.save.upgrades[snap.save.selectedTaxi])}` : '',
            snap.screen === 'receipt' ? `${snap.receipt?.totalEarned ?? 0}:${snap.receipt?.stars ?? 0}` : '',
          ].join('|');

    if (screenKey !== this.lastScreenKey && !isEditingPlate) {
      if (snap.screen !== 'playing') {
        this.clearActivePointers();
      }
      this.lastScreenKey = screenKey;
      this.clearPlayingDynamicHosts();
      this.renderScreenLayer(snap);
    }

    // 2. Non-playing global toast notifications (Garage, Menu, Settings, Missions)
    const toastId = snap.notification?.id ?? -1;
    if (toastId !== this.lastToastId) {
      this.lastToastId = toastId;
      if (snap.screen !== 'playing' && snap.notification) {
        this.globalToastEl.innerHTML = `
          <div class="toast-banner ${snap.notification.kind}">
            <div>${esc(snap.notification.text)}</div>
            ${snap.notification.subtext ? `<div class="toast-sub">${esc(snap.notification.subtext)}</div>` : ''}
          </div>`;
      } else {
        this.globalToastEl.innerHTML = '';
      }
    } else if (!snap.notification && this.globalToastEl.innerHTML !== '') {
      this.globalToastEl.innerHTML = '';
    }

    // 3. Isolated dynamic playing overlays (never mutually wiping each other!)
    if (snap.screen === 'playing') {
      const alertsKey = [
        snap.activeDialogue?.id ? 'dlg' : '',
        snap.activeSubtitle?.text ?? '',
        snap.notification?.id ?? '',
        snap.radarAheadMeters !== null ? Math.round(snap.radarAheadMeters / 15) : -1,
        snap.makasCombo >= 2 && snap.makasTimer > 0 ? snap.makasCombo : 0,
        snap.outOfFuelPrompt ? 'oof' : '',
        snap.boardingStatus ? `${snap.boardingStatus.phase}:${snap.boardingStatus.passengerName}` : '',
      ].join('|');
      if (alertsKey !== this.lastAlertsKey) {
        this.lastAlertsKey = alertsKey;
        this.renderAlertsLayer(snap);
      }

      const dispId = snap.pendingDispatch?.id ?? '';
      if (dispId !== this.lastDispatchId) {
        this.lastDispatchId = dispId;
        this.handledDispatchId = '';
        this.renderDispatchHost(snap);
      }

      const dlgId = snap.activeDialogue?.id ?? '';
      if (dlgId !== this.lastDialogueId) {
        this.lastDialogueId = dlgId;
        this.handledDialogueId = '';
        this.renderDialogueHost(snap);
      }

      const ctxKey = `${snap.contextAction.type}|${snap.contextAction.label}`;
      if (ctxKey !== this.lastContextKey) {
        this.lastContextKey = ctxKey;
        this.renderContextHost(snap);
      }

      this.updateFastPlayingHud(snap);
    } else if (
      this.alertsLayerEl.innerHTML !== '' ||
      this.dispatchHostEl.innerHTML !== '' ||
      this.dialogueHostEl.innerHTML !== '' ||
      this.contextHostEl.innerHTML !== ''
    ) {
      this.clearPlayingDynamicHosts();
    }
  }

  private updateFastPlayingHud(snap: HudSnapshot): void {
    const isCockpit = snap.cameraMode === 'cockpit';
    if (this.cockpitLookPadEl) {
      this.cockpitLookPadEl.style.pointerEvents = isCockpit ? 'auto' : 'none';
    }
    if (this.lookResetBtnEl) {
      this.lookResetBtnEl.style.display = isCockpit && snap.cockpitLookActive ? 'inline-flex' : 'none';
    }
    if (!isCockpit && this.lookPointerId !== null) {
      this.lookPointerId = null;
      this.engine.setLookDragging(false);
    }

    if (this.wheelSvgEl) {
      this.wheelSvgEl.style.transform = `rotate(${(snap.steeringAngle * 92).toFixed(1)}deg)`;
    }
    if (this.speedValEl) this.speedValEl.textContent = String(snap.speedKmh);
    if (this.rpmValEl) this.rpmValEl.textContent = `${Math.round(snap.rpm)} d/dk`;
    if (this.rpmFillEl) {
      const pct = Math.round(snap.rpmRatio * 100);
      this.rpmFillEl.style.width = `${pct}%`;
      this.rpmFillEl.style.background =
        pct >= 82 ? '#ef4444' : pct >= 60 ? '#facc15' : '#22c55e';
    }

    if (this.gearNumEl) this.gearNumEl.textContent = snap.displayGear;
    if (this.gearModeR && this.gearModeN && this.gearModeD) {
      this.gearModeR.classList.toggle('active', snap.gearMode === 'R');
      this.gearModeN.classList.toggle('active', snap.gearMode === 'D' && snap.speedKmh < 1);
      this.gearModeD.classList.toggle('active', snap.gearMode === 'D' && snap.speedKmh >= 1);
    }
    if (this.gearToggleBtnEl) {
      const txt = this.gearToggleBtnEl.querySelector('.btn-label');
      if (txt) txt.textContent = `VİTES ${snap.gearMode}`;
      this.gearToggleBtnEl.classList.toggle('gear-r', snap.gearMode === 'R');
    }
    if (this.camToggleBtnEl) {
      const txt = this.camToggleBtnEl.querySelector('.btn-label');
      if (txt) txt.textContent = isCockpit ? 'DIŞ' : 'İÇ';
    }

    // Trigger crisp pixel animation when automatic transmission shifts gears
    const seq = snap.lastGearShift?.seq ?? -1;
    if (this.gearBadgeEl && seq !== this.lastShiftSeq) {
      this.lastShiftSeq = seq;
      if (snap.lastGearShift) {
        const cls =
          snap.lastGearShift.direction === 'up'
            ? 'shift-up'
            : snap.lastGearShift.direction === 'down'
              ? 'shift-down'
              : 'shift-mode';
        this.gearBadgeEl.classList.remove('shift-up', 'shift-down', 'shift-mode');
        void this.gearBadgeEl.offsetWidth;
        this.gearBadgeEl.classList.add(cls);
        if (this.gearArrowEl) {
          this.gearArrowEl.textContent =
            snap.lastGearShift.direction === 'up'
              ? '▲'
              : snap.lastGearShift.direction === 'down'
                ? '▼'
                : '⇄';
          this.gearArrowEl.classList.remove('show-up', 'show-down', 'show-mode');
          void this.gearArrowEl.offsetWidth;
          this.gearArrowEl.classList.add(
            snap.lastGearShift.direction === 'up'
              ? 'show-up'
              : snap.lastGearShift.direction === 'down'
                ? 'show-down'
                : 'show-mode',
          );
        }
      }
    }

    if (this.fuelFillEl) {
      this.fuelFillEl.style.width = `${snap.fuelPct}%`;
      this.fuelFillEl.style.background =
        snap.fuelPct <= 22 ? '#ef4444' : snap.fuelPct <= 45 ? '#f59e0b' : '#22c55e';
    }
    if (this.fuelTextEl) this.fuelTextEl.textContent = `%${snap.fuelPct}`;
    if (this.cashValEl) this.cashValEl.textContent = `${snap.cash} ₺`;
    if (this.ratingValEl) this.ratingValEl.textContent = snap.avgRating.toFixed(1);

    if (this.leftCtxPillEl) {
      if (snap.fare) {
        const mood = snap.fare.mood;
        const moodLabel = mood >= 70 ? 'KEYİFLİ' : mood >= 45 ? 'İDARE' : 'SİNİRLİ';
        const barColor = mood >= 70 ? '#22c55e' : mood >= 45 ? '#f59e0b' : '#ef4444';
        this.leftCtxPillEl.className = 'pill mood';
        this.leftCtxPillEl.innerHTML = `<span>${moodLabel} %${mood}</span><div class="mini-bar"><div class="mini-bar-fill" style="width:${mood}%;background:${barColor}"></div></div>`;
      } else {
        this.leftCtxPillEl.className = 'pill';
        this.leftCtxPillEl.textContent = snap.district.shortName;
      }
    }

    if (this.meterBoxEl && this.meterStatusEl && this.meterAmountEl && this.meterMetaEl) {
      if (snap.fare) {
        this.meterBoxEl.classList.add('occupied');
        this.meterBoxEl.classList.remove('dispatch-enroute');
        this.meterStatusEl.textContent = snap.overshotDropoff
          ? 'GEÇTİN'
          : snap.fare.useFixedBargain
            ? 'SABİT'
            : snap.fare.isVip
              ? 'VIP'
              : 'DOLU';
        this.meterAmountEl.textContent = `${snap.fare.meteredFare} TL`;
        this.meterMetaEl.textContent = snap.overshotDropoff
          ? `${snap.fare.destination} • DUR!`
          : `${snap.fare.destination} • ${snap.fare.remainingMeters}m`;
      } else if (snap.radioPickup) {
        this.meterBoxEl.classList.remove('occupied');
        this.meterBoxEl.classList.add('dispatch-enroute');
        this.meterStatusEl.textContent = snap.radioPickup.overshot ? 'GEÇTİN' : 'ÇAĞRI';
        this.meterAmountEl.textContent = snap.radioPickup.overshot ? 'DUR!' : `${snap.radioPickup.distanceMeters}m`;
        this.meterMetaEl.textContent = `${snap.radioPickup.passengerName} → ${snap.radioPickup.destination}`;
      } else {
        this.meterBoxEl.classList.remove('occupied', 'dispatch-enroute');
        this.meterStatusEl.textContent = 'BOŞ';
        this.meterAmountEl.textContent = '0 TL';
        this.meterMetaEl.textContent = TARIFF_CONFIG[snap.shift].label;
      }
    }

    if (snap.pendingDispatch) {
      const pct = Math.max(0, Math.min(100, (snap.pendingDispatch.remainingSec / Math.max(1, snap.pendingDispatch.maxSec)) * 100));
      if (this.dispFillEl) {
        this.dispFillEl.style.width = `${pct.toFixed(1)}%`;
      }
      if (this.dispSecEl) {
        this.dispSecEl.textContent = `${Math.ceil(snap.pendingDispatch.remainingSec)}s`;
      }
    }

    if (snap.activeDialogue && this.dlgFillEl) {
      const pct = Math.max(0, Math.min(100, (snap.activeDialogue.remaining / Math.max(1, snap.activeDialogue.expiresIn)) * 100));
      this.dlgFillEl.style.width = `${pct.toFixed(1)}%`;
    }

    if (snap.boardingStatus && this.boardingFillEl) {
      this.boardingFillEl.style.width = `${Math.round(snap.boardingStatus.progress * 100)}%`;
    }
  }

  private renderScreenLayer(snap: HudSnapshot): void {
    this.cockpitLookPadEl = null;
    this.lookResetBtnEl = null;
    this.wheelPadEl = null;
    this.wheelSvgEl = null;
    this.speedValEl = null;
    this.rpmValEl = null;
    this.rpmFillEl = null;
    this.gearBadgeEl = null;
    this.gearNumEl = null;
    this.gearArrowEl = null;
    this.gearModeR = null;
    this.gearModeN = null;
    this.gearModeD = null;
    this.fuelFillEl = null;
    this.fuelTextEl = null;
    this.cashValEl = null;
    this.ratingValEl = null;
    this.leftCtxPillEl = null;
    this.meterBoxEl = null;
    this.meterStatusEl = null;
    this.meterAmountEl = null;
    this.meterMetaEl = null;
    this.gearToggleBtnEl = null;
    this.camToggleBtnEl = null;

    if (snap.screen === 'menu') {
      this.renderMenu(snap);
    } else if (snap.screen === 'garage') {
      this.renderGarage(snap);
    } else if (snap.screen === 'missions') {
      this.renderMissions(snap);
    } else if (snap.screen === 'settings') {
      this.renderSettings(snap);
    } else if (snap.screen === 'paused') {
      this.renderPaused(snap);
    } else if (snap.screen === 'receipt') {
      this.renderReceipt(snap);
    } else {
      this.renderPersistentPlayingShell(snap);
    }
  }

  private renderMenu(snap: HudSnapshot): void {
    const shiftIcon: Record<ShiftTime, PxIconName> = { day: 'sun', sunset: 'sunset', night: 'moon' };
    const shiftButtons = (['day', 'sunset', 'night'] as ShiftTime[])
      .map(
        (sh) => `
      <button class="shift-btn ${snap.shift === sh ? 'active' : ''}" data-shift="${sh}">
        <div class="btn-inline">${pxIcon(shiftIcon[sh], 13)} ${SHIFT_META[sh].label}</div>
        <div style="font-size:9px;opacity:.85">${sh === 'night' ? '+%30 Tarife' : sh === 'sunset' ? '+%10' : 'Normal'}</div>
      </button>`,
      )
      .join('');

    const unclaimed = snap.missions.filter((m) => !m.claimed && m.progress >= m.target).length;

    this.controlsLayerEl.innerHTML = `
      <div class="left-brand">
        <div class="game-title">TAKSİCİ: SARI HAT</div>
        <div class="game-subtitle">Özgün 3D Şehir • Taksimetre • Telsiz Çağrı</div>
        <div class="checker-strip" style="margin-top:6px;max-width:260px"></div>
      </div>
      <div class="stats-strip">
        <div class="pill cash">${pxIcon('cash', 14)} ${snap.cash} ₺</div>
        <div class="pill rating">${pxIcon('star', 13)} ${snap.avgRating.toFixed(1)}</div>
        <div class="pill">${pxIcon('rank', 13)} ${esc(snap.rankTitle)}</div>
      </div>
      <div class="screen-split">
        <div class="panel-right">
          <div class="panel-header">
            <h2>TAKSİ DURAĞI</h2>
            <span class="pill" style="font-size:10px;padding:3px 7px">${pxIcon('plate', 13)} ${esc(snap.save.plateText)}</span>
          </div>
          <div style="font-size:11px;color:#cbd5e1;font-weight:700">Vardiya Seç</div>
          <div class="shift-row">${shiftButtons}</div>
          <button class="btn-primary btn-inline-lg" id="btn-play">${pxIcon('play', 16)} SEFERE ÇIK</button>
          <div class="menu-grid">
            <button class="btn-secondary btn-inline" id="btn-garage">${pxIcon('garage', 14)} Garaj</button>
            <button class="btn-secondary btn-inline" id="btn-missions">${pxIcon('trophy', 14)} Görevler ${unclaimed > 0 ? `(${unclaimed})` : ''}</button>
            <button class="btn-secondary btn-inline" id="btn-settings">${pxIcon('settings', 14)} Ayarlar</button>
            <button class="btn-secondary btn-inline" id="btn-mute">${pxIcon(snap.save.settings.muted ? 'mute' : 'sound', 14)} ${snap.save.settings.muted ? 'Ses Kapalı' : 'Ses Açık'}</button>
          </div>
          <div style="margin-top:auto;font-size:10px;color:#94a3b8;text-align:center">
            ${snap.save.totalRides} Sefer • En İyi Makas x${snap.save.bestMakasCombo} • v1.3
          </div>
        </div>
      </div>
    `;

    this.controlsLayerEl.querySelectorAll('[data-shift]').forEach((btn) => {
      btn.addEventListener('click', () => this.engine.setShift(btn.getAttribute('data-shift') as ShiftTime));
    });
    this.controlsLayerEl.querySelector('#btn-play')?.addEventListener('click', () => this.engine.startNewDrive());
    this.controlsLayerEl.querySelector('#btn-garage')?.addEventListener('click', () => this.engine.setScreen('garage'));
    this.controlsLayerEl.querySelector('#btn-missions')?.addEventListener('click', () => this.engine.setScreen('missions'));
    this.controlsLayerEl.querySelector('#btn-settings')?.addEventListener('click', () => this.engine.setScreen('settings'));
    this.controlsLayerEl.querySelector('#btn-mute')?.addEventListener('click', () => this.engine.toggleMute());
  }

  private renderGarage(snap: HudSnapshot): void {
    const selectedId = snap.save.selectedTaxi;
    const up = snap.save.upgrades[selectedId];
    let bodyHtml = '';

    if (this.garageTab === 'taxis') {
      bodyHtml = TAXI_MODELS.map((m) => {
        const owned = snap.save.ownedTaxis.includes(m.id);
        const active = selectedId === m.id;
        return `
          <div class="item-card ${active ? 'selected' : ''}">
            <div>
              <div class="item-title" style="color:${m.isVip ? '#22d3ee' : '#fef08a'}">${esc(m.name)} ${m.isVip ? '• VIP' : ''}</div>
              <div class="item-desc">${esc(m.tagline)}</div>
              <div class="item-desc">Hız ${m.topSpeedKmh} • Tarife x${m.fareMultiplier.toFixed(2)}</div>
            </div>
            <button class="item-cta ${owned ? 'owned' : ''}" data-taxi="${m.id}">
              ${active ? 'SEÇİLİ' : owned ? 'SEÇ' : `${m.price} ₺`}
            </button>
          </div>`;
      }).join('');
    } else if (this.garageTab === 'upgrades') {
      bodyHtml = (['engine', 'brakes', 'tank'] as UpgradeKey[])
        .map((k) => {
          const meta = UPGRADE_META[k];
          const lvl = up[k];
          const max = lvl >= 3;
          const cost = max ? 0 : meta.costs[lvl];
          return `
            <div class="item-card">
              <div>
                <div class="item-title">${meta.name} • Sv ${lvl}/3</div>
                <div class="item-desc">${meta.bonusPerLevel}</div>
              </div>
              <button class="item-cta ${max ? 'muted' : ''}" data-up="${k}">
                ${max ? 'MAX' : `${cost} ₺`}
              </button>
            </div>`;
        })
        .join('');
    } else {
      bodyHtml = `
        <div class="item-card" style="flex-direction:column;align-items:stretch">
          <div class="item-title">Özel Plaka</div>
          <div style="display:flex;gap:6px;margin-top:4px">
            <input type="text" class="plate-input" id="plate-input" maxlength="11" value="${esc(snap.save.plateText)}" />
            <button class="item-cta" id="btn-save-plate">KAYDET</button>
          </div>
        </div>
        <div style="font-size:11px;font-weight:800;color:#cbd5e1">Ayna Süsü</div>
        <div class="tab-row" style="flex-wrap:wrap">
          ${ORNAMENTS.map((o) => {
            const owned = snap.save.ownedOrnaments.includes(o.id);
            const active = snap.save.ornament === o.id;
            const label = active ? `${pxIcon('check', 11)} ` : owned ? '' : `(${o.cost}₺) `;
            return `
            <button class="toggle-chip ${active ? 'active' : ''}" data-orn="${o.id}">
              ${esc(o.label)} ${label}
            </button>`;
          }).join('')}
        </div>
        <div style="font-size:11px;font-weight:800;color:#cbd5e1;margin-top:4px">Korna Sesi</div>
        <div class="tab-row" style="flex-wrap:wrap">
          ${HORNS.map((h) => {
            const owned = snap.save.ownedHorns.includes(h.id);
            const active = snap.save.horn === h.id;
            const label = active ? pxIcon('check', 11) : owned ? 'TAK' : `${h.cost}₺`;
            return `
            <button class="toggle-chip ${active ? 'active' : ''}" data-horn="${h.id}">
              ${esc(h.label)} • ${label}
            </button>`;
          }).join('')}
        </div>
      `;
    }

    this.controlsLayerEl.innerHTML = `
      <div class="left-brand">
        <div class="game-title" style="font-size:24px">GARAJ &amp; MODİFİYE</div>
        <div class="game-subtitle">Canlı 3D Önizleme</div>
      </div>
      <div class="stats-strip">
        <div class="pill cash">${pxIcon('cash', 14)} ${snap.cash} ₺</div>
        <div class="pill">${pxIcon('plate', 13)} ${esc(snap.save.plateText)}</div>
      </div>
      <div class="screen-split">
        <div class="panel-right wide">
          <div class="panel-header">
            <h2>TAKSİ FİLOSU</h2>
            <button class="btn-secondary btn-inline" id="btn-back" style="padding:5px 10px">${pxIcon('back', 13)} Geri</button>
          </div>
          <div class="tab-row">
            <button class="tab-btn ${this.garageTab === 'taxis' ? 'active' : ''}" data-gtab="taxis">Taksiler</button>
            <button class="tab-btn ${this.garageTab === 'upgrades' ? 'active' : ''}" data-gtab="upgrades">Yükseltme</button>
            <button class="tab-btn ${this.garageTab === 'style' ? 'active' : ''}" data-gtab="style">Plaka &amp; Süs</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:7px">${bodyHtml}</div>
        </div>
      </div>
    `;

    this.controlsLayerEl.querySelector('#btn-back')?.addEventListener('click', () => this.engine.closeModal());
    this.controlsLayerEl.querySelectorAll('[data-gtab]').forEach((b) => {
      b.addEventListener('click', () => {
        this.garageTab = b.getAttribute('data-gtab') as GarageTab;
        this.lastScreenKey = '';
        this.update(this.latestSnapshot!);
      });
    });
    this.controlsLayerEl.querySelectorAll('[data-taxi]').forEach((b) => {
      b.addEventListener('click', () =>
        this.engine.buyOrSelectTaxi(b.getAttribute('data-taxi') as typeof selectedId),
      );
    });
    this.controlsLayerEl.querySelectorAll('[data-up]').forEach((b) => {
      b.addEventListener('click', () =>
        this.engine.buyUpgrade(b.getAttribute('data-up') as UpgradeKey),
      );
    });
    this.controlsLayerEl.querySelectorAll('[data-orn]').forEach((b) => {
      b.addEventListener('click', () =>
        this.engine.selectOrnament(b.getAttribute('data-orn') as typeof snap.save.ornament),
      );
    });
    this.controlsLayerEl.querySelectorAll('[data-horn]').forEach((b) => {
      b.addEventListener('click', () =>
        this.engine.selectHorn(b.getAttribute('data-horn') as typeof snap.save.horn),
      );
    });
    this.controlsLayerEl.querySelector('#btn-save-plate')?.addEventListener('click', () => {
      const input = this.controlsLayerEl.querySelector('#plate-input') as HTMLInputElement | null;
      if (input) {
        input.blur();
        this.engine.setPlateText(input.value);
      }
    });
  }

  private renderMissions(snap: HudSnapshot): void {
    const cards = snap.missions
      .map((m) => {
        const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
        const ready = !m.claimed && m.progress >= m.target;
        return `
          <div class="item-card ${ready ? 'selected' : ''}">
            <div style="flex:1">
              <div class="item-title">${esc(m.title)}</div>
              <div class="item-desc">${esc(m.description)} (${Math.min(m.target, m.progress)}/${m.target})</div>
              <div class="mini-bar" style="width:100%;margin-top:5px">
                <div class="mini-bar-fill" style="width:${pct}%;background:${ready ? '#22c55e' : '#facc15'}"></div>
              </div>
            </div>
            <button class="item-cta ${m.claimed ? 'muted' : ready ? 'owned' : 'muted'}" data-claim="${m.id}">
              ${m.claimed ? 'ALINDI' : ready ? `AL +${m.reward}₺` : `+${m.reward}₺`}
            </button>
          </div>`;
      })
      .join('');

    this.controlsLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="panel-header">
            <h2 class="btn-inline">${pxIcon('trophy', 16)} GÜNLÜK GÖREVLER</h2>
            <button class="btn-secondary" id="btn-close">Kapat</button>
          </div>
          <div class="checker-strip"></div>
          ${cards}
          <div style="font-size:11px;color:#cbd5e1;text-align:center">
            Rütbe: <strong>${esc(snap.rankTitle)}</strong> • Toplam Kazanç: <strong>${snap.save.totalEarnings} ₺</strong>
          </div>
        </div>
      </div>`;

    this.controlsLayerEl.querySelector('#btn-close')?.addEventListener('click', () => this.engine.closeModal());
    this.controlsLayerEl.querySelectorAll('[data-claim]').forEach((b) => {
      b.addEventListener('click', () => this.engine.claimMission(b.getAttribute('data-claim')!));
    });
  }

  private renderSettings(snap: HudSnapshot): void {
    const s = snap.save.settings;
    this.controlsLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="panel-header">
            <h2 class="btn-inline">${pxIcon('settings', 16)} AYARLAR</h2>
            <button class="btn-secondary" id="btn-close">Kapat</button>
          </div>
          <div class="checker-strip"></div>
          <div class="setting-row">
            <span>Grafik Kalitesi</span>
            <div class="toggle-group">
              ${(['low', 'medium', 'high'] as QualityLevel[])
                .map(
                  (q) =>
                    `<button class="toggle-chip ${s.quality === q ? 'active' : ''}" data-q="${q}">${q === 'low' ? 'Düşük' : q === 'medium' ? 'Orta' : 'Yüksek'}</button>`,
                )
                .join('')}
            </div>
          </div>
          <div class="setting-row">
            <span>Direksiyon Modu</span>
            <div class="toggle-group">
              <button class="toggle-chip ${s.steerMode === 'wheel' ? 'active' : ''}" data-sm="wheel">Simit</button>
              <button class="toggle-chip ${s.steerMode === 'buttons' ? 'active' : ''}" data-sm="buttons">Sol/Sağ</button>
            </div>
          </div>
          <div class="setting-row">
            <span>Şerit Asistanı</span>
            <button class="toggle-chip ${s.laneAssist ? 'active' : ''}" id="btn-lane">${s.laneAssist ? 'AÇIK' : 'KAPALI'}</button>
          </div>
          <div class="setting-row">
            <span>Titreşim</span>
            <button class="toggle-chip ${s.haptics ? 'active' : ''}" id="btn-hap">${s.haptics ? 'AÇIK' : 'KAPALI'}</button>
          </div>
          <div class="setting-row">
            <span>Ses</span>
            <button class="toggle-chip ${!s.muted ? 'active' : ''}" id="btn-snd">${s.muted ? 'KAPALI' : 'AÇIK'}</button>
          </div>
        </div>
      </div>`;

    this.controlsLayerEl.querySelector('#btn-close')?.addEventListener('click', () => this.engine.closeModal());
    this.controlsLayerEl.querySelectorAll('[data-q]').forEach((b) => {
      b.addEventListener('click', () =>
        this.engine.updateSettings({ quality: b.getAttribute('data-q') as QualityLevel }),
      );
    });
    this.controlsLayerEl.querySelectorAll('[data-sm]').forEach((b) => {
      b.addEventListener('click', () =>
        this.engine.updateSettings({ steerMode: b.getAttribute('data-sm') as 'wheel' | 'buttons' }),
      );
    });
    this.controlsLayerEl.querySelector('#btn-lane')?.addEventListener('click', () =>
      this.engine.updateSettings({ laneAssist: !s.laneAssist }),
    );
    this.controlsLayerEl.querySelector('#btn-hap')?.addEventListener('click', () =>
      this.engine.updateSettings({ haptics: !s.haptics }),
    );
    this.controlsLayerEl.querySelector('#btn-snd')?.addEventListener('click', () => this.engine.toggleMute());
  }

  private renderPaused(snap: HudSnapshot): void {
    this.controlsLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" style="width:min(340px,80vw);text-align:center">
          <h2 style="color:#facc15;font-size:20px">DURAKLATILDI</h2>
          <div class="checker-strip"></div>
          <div style="font-size:12px;color:#cbd5e1">${esc(snap.district.name)} • Kasa: <strong>${snap.cash} ₺</strong></div>
          <button class="btn-primary btn-inline-lg" id="btn-resume">${pxIcon('play', 15)} DEVAM ET</button>
          <div class="menu-grid">
            <button class="btn-secondary btn-inline" id="btn-restart">${pxIcon('refresh', 13)} Yeniden</button>
            <button class="btn-secondary btn-inline" id="btn-settings">${pxIcon('settings', 13)} Ayarlar</button>
          </div>
          <button class="btn-secondary btn-inline-lg" id="btn-home">${pxIcon('home', 14)} Ana Menüye Dön</button>
        </div>
      </div>`;

    this.controlsLayerEl.querySelector('#btn-resume')?.addEventListener('click', () => this.engine.setScreen('playing'));
    this.controlsLayerEl.querySelector('#btn-restart')?.addEventListener('click', () => this.engine.startNewDrive());
    this.controlsLayerEl.querySelector('#btn-settings')?.addEventListener('click', () => this.engine.setScreen('settings'));
    this.controlsLayerEl.querySelector('#btn-home')?.addEventListener('click', () => this.engine.setScreen('menu'));
  }

  private renderReceipt(snap: HudSnapshot): void {
    const r = snap.receipt;
    if (!r) return;
    const starStr = '★'.repeat(Math.round(r.stars)) + '☆'.repeat(Math.max(0, 5 - Math.round(r.stars)));
    this.controlsLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" style="width:min(390px,86vw)">
          <div class="panel-header">
            <h2 class="btn-inline">${pxIcon('receipt', 16)} SEFER FİŞİ</h2>
            <span style="color:#fbbf24;font-weight:900;font-size:15px">${starStr} ${r.stars.toFixed(1)}</span>
          </div>
          <div class="checker-strip"></div>
          <div style="font-size:12px;color:#e2e8f0">
            <strong>${esc(r.passengerName)}</strong> → ${esc(r.destination)} (${r.distanceKm.toFixed(2)} km)
          </div>
          <div style="font-size:11px;color:#86efac;font-style:italic">“${esc(r.comment)}”</div>
          <div class="receipt-rows">
            <div class="receipt-row"><span>${r.useFixedBargain ? 'Pazarlık Ücreti' : r.isNightTariff ? 'Taksimetre (Gece +%30)' : 'Taksimetre'}</span><strong>+${r.baseMeterFare} ₺</strong></div>
            ${r.timeBonus > 0 ? `<div class="receipt-row pos"><span>Zaman / Çağrı Bonusu</span><strong>+${r.timeBonus} ₺</strong></div>` : ''}
            ${r.comfortTip > 0 ? `<div class="receipt-row pos"><span>Yumuşak Sürüş Bahşişi</span><strong>+${r.comfortTip} ₺</strong></div>` : ''}
            ${r.dialogueTip > 0 ? `<div class="receipt-row pos"><span>Sohbet Bahşişi</span><strong>+${r.dialogueTip} ₺</strong></div>` : ''}
            ${r.nearMissBonus > 0 ? `<div class="receipt-row pos"><span>Makas Kombosu</span><strong>+${r.nearMissBonus} ₺</strong></div>` : ''}
            ${r.radarPenalty > 0 ? `<div class="receipt-row neg"><span>Hız Radarı Cezası</span><strong>-${r.radarPenalty} ₺</strong></div>` : ''}
            ${r.damagePenalty > 0 ? `<div class="receipt-row neg"><span>Çarpışma Kesintisi</span><strong>-${r.damagePenalty} ₺</strong></div>` : ''}
          </div>
          <div class="receipt-total">
            <span>TOPLAM KAZANÇ</span>
            <span>+${r.totalEarned} ₺</span>
          </div>
          <button class="btn-primary btn-inline-lg" id="btn-next-ride">YENİ YOLCU ARA ${pxIcon('play', 14)}</button>
        </div>
      </div>`;

    this.controlsLayerEl.querySelector('#btn-next-ride')?.addEventListener('click', () => this.engine.closeReceipt());
  }

  private renderPersistentPlayingShell(snap: HudSnapshot): void {
    const isCockpit = snap.cameraMode === 'cockpit';
    const steerControlHtml =
      snap.save.settings.steerMode === 'wheel'
        ? `
          <div class="wheel-pad" id="wheel-pad">
            <svg class="wheel-svg" id="wheel-svg" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-label="Direksiyon">
              <!-- Outer dark pixel rim -->
              <rect x="9" y="1" width="14" height="3" fill="#09090b"/>
              <rect x="5" y="3" width="5" height="3" fill="#09090b"/>
              <rect x="22" y="3" width="5" height="3" fill="#09090b"/>
              <rect x="3" y="5" width="3" height="5" fill="#09090b"/>
              <rect x="26" y="5" width="3" height="5" fill="#09090b"/>
              <rect x="1" y="9" width="4" height="14" fill="#09090b"/>
              <rect x="27" y="9" width="4" height="14" fill="#09090b"/>
              <rect x="3" y="22" width="3" height="5" fill="#09090b"/>
              <rect x="26" y="22" width="3" height="5" fill="#09090b"/>
              <rect x="5" y="26" width="5" height="3" fill="#09090b"/>
              <rect x="22" y="26" width="5" height="3" fill="#09090b"/>
              <rect x="9" y="28" width="14" height="3" fill="#09090b"/>
              <!-- Chunky steering rim grip -->
              <rect x="10" y="2" width="12" height="3" fill="#334155"/>
              <rect x="6" y="4" width="5" height="3" fill="#334155"/>
              <rect x="21" y="4" width="5" height="3" fill="#334155"/>
              <rect x="4" y="6" width="3" height="5" fill="#475569"/>
              <rect x="25" y="6" width="3" height="5" fill="#475569"/>
              <rect x="2" y="10" width="3" height="12" fill="#475569"/>
              <rect x="27" y="10" width="3" height="12" fill="#475569"/>
              <rect x="4" y="21" width="3" height="5" fill="#1e293b"/>
              <rect x="25" y="21" width="3" height="5" fill="#1e293b"/>
              <rect x="6" y="25" width="5" height="3" fill="#1e293b"/>
              <rect x="21" y="25" width="5" height="3" fill="#1e293b"/>
              <rect x="10" y="27" width="12" height="3" fill="#1e293b"/>
              <!-- Rim top highlight pixels -->
              <rect x="10" y="2" width="12" height="1" fill="#64748b"/>
              <rect x="2" y="11" width="1" height="9" fill="#64748b"/>
              <rect x="29" y="11" width="1" height="9" fill="#64748b"/>
              <!-- Yellow top centering marker -->
              <rect x="14" y="1" width="4" height="5" fill="#09090b"/>
              <rect x="15" y="2" width="2" height="3" fill="#facc15"/>
              <!-- Side thumb grip blocks -->
              <rect x="1" y="13" width="5" height="6" fill="#09090b"/>
              <rect x="2" y="14" width="3" height="4" fill="#facc15"/>
              <rect x="26" y="13" width="5" height="6" fill="#09090b"/>
              <rect x="27" y="14" width="3" height="4" fill="#facc15"/>
              <!-- Pixel spokes -->
              <rect x="5" y="14" width="22" height="4" fill="#09090b"/>
              <rect x="5" y="15" width="22" height="2" fill="#475569"/>
              <rect x="14" y="16" width="4" height="12" fill="#09090b"/>
              <rect x="15" y="16" width="2" height="11" fill="#334155"/>
              <!-- Center horn boss -->
              <rect x="11" y="11" width="10" height="10" fill="#09090b"/>
              <rect x="12" y="12" width="8" height="8" fill="#facc15"/>
              <rect x="13" y="13" width="6" height="6" fill="#0f172a"/>
              <!-- Crisp pixel T emblem & taxi checker accent -->
              <rect x="13" y="13" width="1" height="1" fill="#facc15"/>
              <rect x="15" y="13" width="1" height="1" fill="#facc15"/>
              <rect x="17" y="13" width="1" height="1" fill="#facc15"/>
              <rect x="13" y="15" width="6" height="1" fill="#facc15"/>
              <rect x="15" y="16" width="2" height="3" fill="#fef08a"/>
            </svg>
          </div>`
        : `
          <div class="steer-buttons">
            <button class="steer-btn" id="btn-steer-l" aria-label="Sola Dön">${pxIcon('left', 26)}</button>
            <button class="steer-btn" id="btn-steer-r" aria-label="Sağa Dön">${pxIcon('right', 26)}</button>
          </div>`;

    this.controlsLayerEl.innerHTML = `
      <div class="cockpit-look-pad" id="cockpit-look-pad" style="pointer-events:${isCockpit ? 'auto' : 'none'}"></div>
      <button class="hud-icon-btn look-reset-btn" id="btn-look-reset" style="display:${isCockpit && snap.cockpitLookActive ? 'inline-flex' : 'none'}">${pxIcon('center', 13)} ORTALA</button>
      <div class="hud-top">
        <div class="hud-group">
          <div class="pill cash" id="cash-val">${snap.cash} ₺</div>
          <div class="pill rating">${pxIcon('star', 12)} <span id="rating-val">${snap.avgRating.toFixed(1)}</span></div>
          <div class="pill" id="left-ctx-pill">${esc(snap.district.shortName)}</div>
        </div>

        <div class="taximeter-pill" id="meter-box">
          <span class="taximeter-status" id="meter-status">BOŞ</span>
          <span class="taximeter-val" id="meter-val">0 TL</span>
          <span class="taximeter-meta" id="meter-meta">${TARIFF_CONFIG[snap.shift].label}</span>
        </div>

        <div class="hud-group">
          <div class="pill">
            ${pxIcon('fuel', 13)}
            <div class="mini-bar"><div class="mini-bar-fill" id="fuel-fill" style="width:${snap.fuelPct}%;background:#22c55e"></div></div>
            <span id="fuel-text">%${snap.fuelPct}</span>
          </div>
          <button class="hud-icon-btn accent" id="btn-cam">${pxIcon('cam', 13)} <span class="btn-label">${isCockpit ? 'DIŞ' : 'İÇ'}</span></button>
          <button class="hud-icon-btn" id="btn-pause" aria-label="Duraklat">${pxIcon('pause', 13)}</button>
        </div>
      </div>

      <div class="controls-left">
        ${steerControlHtml}
        <div class="speed-box">
          <div class="speed-col">
            <div class="speed-num" id="speed-val">${snap.speedKmh}</div>
            <div class="speed-unit">KM/H • <span id="rpm-val">${Math.round(snap.rpm)} d/dk</span></div>
            <div class="rpm-bar"><div class="rpm-bar-fill" id="rpm-fill" style="width:15%"></div></div>
          </div>
          <div class="gear-stack">
            <div class="gear-badge" id="gear-badge">
              <span class="gear-auto-tag">AUTO</span>
              <span class="gear-num" id="gear-num">${snap.displayGear}</span>
              <span class="gear-shift-arrow" id="gear-arrow">▲</span>
            </div>
            <div class="gear-prnd">
              <span id="gmode-r">R</span>
              <span id="gmode-n">N</span>
              <span id="gmode-d">D</span>
            </div>
          </div>
        </div>
      </div>

      <div class="controls-right">
        <div class="aux-stack">
          <div class="aux-row">
            <button class="aux-btn ${snap.gearMode === 'R' ? 'gear-r' : ''}" id="btn-gear">${pxIcon('gear', 12)} <span class="btn-label">VİTES ${snap.gearMode}</span></button>
            <button class="aux-btn" id="btn-flash">${pxIcon('flash', 12)} <span>SELEKTÖR</span></button>
          </div>
          <button class="aux-btn" id="btn-horn">${pxIcon('horn', 12)} <span>KORNA</span></button>
        </div>
        <button class="pedal-btn pedal-brake" id="btn-brake">${pxIcon('brake', 18)}<span>FREN</span></button>
        <button class="pedal-btn pedal-gas" id="btn-gas">${pxIcon('gas', 20)}<span>GAZ</span></button>
      </div>
    `;

    // Cache fast DOM references once per persistent HUD shell mount
    this.cockpitLookPadEl = this.controlsLayerEl.querySelector('#cockpit-look-pad');
    this.lookResetBtnEl = this.controlsLayerEl.querySelector('#btn-look-reset');
    this.wheelPadEl = this.controlsLayerEl.querySelector('#wheel-pad');
    this.wheelSvgEl = this.controlsLayerEl.querySelector('#wheel-svg');
    this.speedValEl = this.controlsLayerEl.querySelector('#speed-val');
    this.rpmValEl = this.controlsLayerEl.querySelector('#rpm-val');
    this.rpmFillEl = this.controlsLayerEl.querySelector('#rpm-fill');
    this.gearBadgeEl = this.controlsLayerEl.querySelector('#gear-badge');
    this.gearNumEl = this.controlsLayerEl.querySelector('#gear-num');
    this.gearArrowEl = this.controlsLayerEl.querySelector('#gear-arrow');
    this.gearModeR = this.controlsLayerEl.querySelector('#gmode-r');
    this.gearModeN = this.controlsLayerEl.querySelector('#gmode-n');
    this.gearModeD = this.controlsLayerEl.querySelector('#gmode-d');
    this.fuelFillEl = this.controlsLayerEl.querySelector('#fuel-fill');
    this.fuelTextEl = this.controlsLayerEl.querySelector('#fuel-text');
    this.cashValEl = this.controlsLayerEl.querySelector('#cash-val');
    this.ratingValEl = this.controlsLayerEl.querySelector('#rating-val');
    this.leftCtxPillEl = this.controlsLayerEl.querySelector('#left-ctx-pill');
    this.meterBoxEl = this.controlsLayerEl.querySelector('#meter-box');
    this.meterStatusEl = this.controlsLayerEl.querySelector('#meter-status');
    this.meterAmountEl = this.controlsLayerEl.querySelector('#meter-val');
    this.meterMetaEl = this.controlsLayerEl.querySelector('#meter-meta');
    this.gearToggleBtnEl = this.controlsLayerEl.querySelector('#btn-gear');
    this.camToggleBtnEl = this.controlsLayerEl.querySelector('#btn-cam');

    const tryCapture = (el: HTMLElement, pointerId: number) => {
      try {
        el.setPointerCapture?.(pointerId);
      } catch {
        // Ignore synthetic or already-canceled pointer IDs (e.g., rapid multi-touch cancel)
      }
    };

    // Full-screen cockpit free-look drag pad (works concurrently with steering & pedals!)
    const lookPad = this.cockpitLookPadEl;
    lookPad?.addEventListener('pointerdown', (e) => {
      if (this.latestSnapshot?.cameraMode !== 'cockpit') return;
      if (this.lookPointerId !== null) return;
      e.preventDefault();
      this.lookPointerId = e.pointerId;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
      tryCapture(lookPad, e.pointerId);
      const now = performance.now();
      if (now - this.lastLookTapMs < 280) {
        this.lastLookTapMs = 0;
        this.engine.resetCockpitLook();
      } else {
        this.lastLookTapMs = now;
        this.engine.setLookDragging(true);
      }
    });

    // Bind persistent multi-touch controls with guarded pointer capture
    const wheelPad = this.wheelPadEl;
    wheelPad?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.wheelPointerId = e.pointerId;
      wheelPad.classList.add('active');
      tryCapture(wheelPad, e.pointerId);
      const rect = wheelPad.getBoundingClientRect();
      this.wheelCenterX = rect.left + rect.width / 2;
      this.engine.setSteer(Math.max(-1, Math.min(1, (e.clientX - this.wheelCenterX) / 68)));
    });

    const steerL = this.controlsLayerEl.querySelector('#btn-steer-l') as HTMLElement | null;
    const steerR = this.controlsLayerEl.querySelector('#btn-steer-r') as HTMLElement | null;
    steerL?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.btnLeftPointers.add(e.pointerId);
      tryCapture(steerL, e.pointerId);
      steerL.classList.add('active');
      this.engine.setSteer(-1);
    });
    steerR?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.btnRightPointers.add(e.pointerId);
      tryCapture(steerR, e.pointerId);
      steerR.classList.add('active');
      this.engine.setSteer(1);
    });

    const gasBtn = this.controlsLayerEl.querySelector('#btn-gas') as HTMLElement | null;
    gasBtn?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.gasPointers.add(e.pointerId);
      tryCapture(gasBtn, e.pointerId);
      gasBtn.classList.add('active');
      this.engine.setThrottle(1);
    });

    const brakeBtn = this.controlsLayerEl.querySelector('#btn-brake') as HTMLElement | null;
    brakeBtn?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.brakePointers.add(e.pointerId);
      tryCapture(brakeBtn, e.pointerId);
      brakeBtn.classList.add('active');
      this.engine.setBrake(1);
    });

    // Multi-touch instant pointerdown on HUD buttons (never interrupts held pedals!)
    const bindInstant = (sel: string, fn: () => void) => {
      this.controlsLayerEl.querySelector(sel)?.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        fn();
      });
    };
    bindInstant('#btn-look-reset', () => this.engine.resetCockpitLook());
    bindInstant('#btn-cam', () => this.engine.toggleCamera());
    bindInstant('#btn-pause', () => this.engine.setScreen('paused'));
    bindInstant('#btn-horn', () => this.engine.honk());
    bindInstant('#btn-flash', () => this.engine.flashLights());
    bindInstant('#btn-gear', () => this.engine.toggleGear());
  }

  private renderAlertsLayer(snap: HudSnapshot): void {
    const boardingHtml = snap.boardingStatus
      ? `
        <div class="boarding-pill ${snap.boardingStatus.phase}">
          <div class="btn-inline">${pxIcon('door', 13)} ${esc(snap.boardingStatus.passengerName)} ${snap.boardingStatus.phase === 'pickup' ? 'biniyor...' : 'iniyor...'}</div>
          <div class="boarding-bar"><div class="boarding-bar-fill" id="boarding-fill" style="width:${Math.round(snap.boardingStatus.progress * 100)}%"></div></div>
        </div>`
      : '';

    const alertsHtml = snap.activeDialogue
      ? boardingHtml
      : `
      <div class="floating-alerts">
        ${boardingHtml}
        ${!snap.boardingStatus && snap.radarAheadMeters !== null ? `<div class="radar-pill btn-inline">${pxIcon('radar', 12)} RADAR ${snap.radarAheadMeters}m • MAX ${snap.speedLimit}</div>` : ''}
        ${!snap.boardingStatus && snap.makasCombo >= 2 && snap.makasTimer > 0 ? `<div class="makas-badge btn-inline">${pxIcon('flame', 13)} MAKAS x${snap.makasCombo}</div>` : ''}
        ${
          !snap.boardingStatus && snap.notification
            ? `<div class="toast-banner ${snap.notification.kind}">
                <div>${esc(snap.notification.text)}</div>
                ${snap.notification.subtext ? `<div class="toast-sub">${esc(snap.notification.subtext)}</div>` : ''}
              </div>`
            : ''
        }
      </div>`;

    const oofHtml = snap.outOfFuelPrompt
      ? `
        <div class="fuel-rescue">
          <div class="btn-inline" style="font-size:15px;font-weight:900;color:#ef4444">${pxIcon('fuel', 16)} YAKIT BİTTİ!</div>
          <div style="font-size:12px;color:#cbd5e1;margin-top:4px">Yol yardımı bidon getirsin mi?</div>
          <button id="btn-rescue">90 ₺ • %45 YAKIT AL</button>
        </div>`
      : '';

    this.alertsLayerEl.innerHTML = `
      ${alertsHtml}
      ${oofHtml}
      ${
        snap.activeSubtitle
          ? `<div class="subtitle-pill" style="color:${snap.activeSubtitle.color ?? '#fff'}">
              <strong>${esc(snap.activeSubtitle.speaker)}:</strong> ${esc(snap.activeSubtitle.text)}
            </div>`
          : ''
      }
    `;

    this.boardingFillEl = this.alertsLayerEl.querySelector('#boarding-fill');
    this.alertsLayerEl.querySelector('#btn-rescue')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.engine.buyEmergencyFuel();
    });
  }

  private renderDispatchHost(snap: HudSnapshot): void {
    this.dispSecEl = null;
    this.dispFillEl = null;
    const d = snap.pendingDispatch;
    if (!d) {
      this.dispatchHostEl.innerHTML = '';
      return;
    }

    const pct = Math.max(0, Math.min(100, (d.remainingSec / Math.max(1, d.maxSec)) * 100));
    this.dispatchHostEl.innerHTML = `
      <div class="dispatch-card">
        <div class="dispatch-head">
          <span class="btn-inline">${pxIcon('radio', 13)} TELSİZ ÇAĞRI ${d.isVip ? '• VIP' : ''}</span>
          <span class="dispatch-sec" id="disp-sec">${Math.ceil(d.remainingSec)}s</span>
        </div>
        <div class="dispatch-title">${esc(d.passengerName)} <span style="font-size:10px;opacity:.85">• ${ARCHETYPE_INFO[d.archetype].label}</span></div>
        <div class="dispatch-sub">→ ${esc(d.destination)} (${d.distanceMeters}m)${d.bonusTip > 0 ? ` • +${d.bonusTip}₺` : ''}</div>
        <div class="dispatch-timer"><div class="dispatch-timer-fill" id="disp-fill" style="width:${pct.toFixed(1)}%"></div></div>
        <div class="dispatch-actions">
          <button class="btn-accept" id="btn-disp-ok">KABUL</button>
          ${d.bargainFare !== null ? `<button class="btn-bargain" id="btn-disp-bg">${d.bargainFare}₺ SABİT</button>` : ''}
          <button class="btn-pass" id="btn-disp-no">PAS</button>
        </div>
      </div>`;

    this.dispSecEl = this.dispatchHostEl.querySelector('#disp-sec');
    this.dispFillEl = this.dispatchHostEl.querySelector('#disp-fill');

    const handleOnce = (id: string, fn: () => void) => (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.handledDispatchId === id) return;
      this.handledDispatchId = id;
      fn();
    };
    this.dispatchHostEl.querySelector('#btn-disp-ok')?.addEventListener('pointerdown', handleOnce(d.id, () => this.engine.acceptDispatch(false)));
    this.dispatchHostEl.querySelector('#btn-disp-bg')?.addEventListener('pointerdown', handleOnce(d.id, () => this.engine.acceptDispatch(true)));
    this.dispatchHostEl.querySelector('#btn-disp-no')?.addEventListener('pointerdown', handleOnce(d.id, () => this.engine.rejectDispatch()));
  }

  private renderDialogueHost(snap: HudSnapshot): void {
    this.dlgFillEl = null;
    const dlg = snap.activeDialogue;
    if (!dlg) {
      this.dialogueHostEl.innerHTML = '';
      return;
    }

    const pct = Math.max(0, Math.min(100, (dlg.remaining / Math.max(1, dlg.expiresIn)) * 100));
    this.dialogueHostEl.innerHTML = `
      <div class="dialogue-card">
        <div class="dialogue-speaker btn-inline">${pxIcon('chat', 13)} ${esc(dlg.speaker)}</div>
        <div class="dialogue-q">“${esc(dlg.question)}”</div>
        <div class="dialogue-timer"><div class="dialogue-timer-fill" id="dlg-fill" style="width:${pct.toFixed(1)}%"></div></div>
        <div class="dialogue-opts">
          ${dlg.options.map((o) => `<button data-dopt="${o.id}">${esc(o.label)}</button>`).join('')}
        </div>
      </div>`;

    this.dlgFillEl = this.dialogueHostEl.querySelector('#dlg-fill');

    this.dialogueHostEl.querySelectorAll('[data-dopt]').forEach((b) => {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.handledDialogueId === dlg.id) return;
        this.handledDialogueId = dlg.id;
        this.engine.pickDialogueOption(b.getAttribute('data-dopt')!);
      });
    });
  }

  private renderContextHost(snap: HudSnapshot): void {
    if (snap.contextAction.type === 'none') {
      this.contextHostEl.innerHTML = '';
      return;
    }
    this.contextHostEl.innerHTML = `<div class="context-btn-host"><button class="context-btn ${snap.contextAction.type}" id="btn-context">${esc(snap.contextAction.label)}</button></div>`;
    this.contextHostEl.querySelector('#btn-context')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.engine.triggerContextAction();
    });
  }
}
