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

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (ch) =>
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;',
  );
}

export class HudController {
  private garageTab: GarageTab = 'taxis';
  private lastRenderKey = '';
  private latestSnapshot: HudSnapshot | null = null;

  // Persistent multi-touch pointer IDs so steering + gas + brake + horn work concurrently
  private wheelPointerId: number | null = null;
  private wheelCenterX = 0;
  private gasPointers = new Set<number>();
  private brakePointers = new Set<number>();
  private btnLeftPointers = new Set<number>();
  private btnRightPointers = new Set<number>();
  private keyState = new Set<string>();

  // Refs to fast-updating DOM nodes during gameplay to avoid full re-renders every frame
  private hudOverlayEl: HTMLDivElement;
  private wheelSvgEl: SVGSVGElement | null = null;
  private speedValEl: HTMLElement | null = null;
  private rpmValEl: HTMLElement | null = null;
  private gearValEl: HTMLElement | null = null;
  private fuelFillEl: HTMLElement | null = null;
  private fuelTextEl: HTMLElement | null = null;
  private cashValEl: HTMLElement | null = null;
  private meterBoxEl: HTMLElement | null = null;
  private meterStatusEl: HTMLElement | null = null;
  private meterAmountEl: HTMLElement | null = null;
  private meterMetaEl: HTMLElement | null = null;
  private moodFillEl: HTMLElement | null = null;
  private moodTextEl: HTMLElement | null = null;
  private radarFlashEl: HTMLDivElement;

  constructor(
    private root: HTMLElement,
    private engine: GameEngine,
  ) {
    this.radarFlashEl = document.createElement('div');
    this.radarFlashEl.className = 'radar-flash';
    this.radarFlashEl.style.opacity = '0';

    this.hudOverlayEl = document.createElement('div');
    this.root.appendChild(this.hudOverlayEl);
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
        this.engine.setSteer(0);
      }
      if (this.gasPointers.delete(e.pointerId)) {
        if (this.gasPointers.size === 0) this.engine.setThrottle(0);
      }
      if (this.brakePointers.delete(e.pointerId)) {
        if (this.brakePointers.size === 0) this.engine.setBrake(0);
      }
      if (this.btnLeftPointers.delete(e.pointerId) || this.btnRightPointers.delete(e.pointerId)) {
        const s = (this.btnRightPointers.size > 0 ? 1 : 0) - (this.btnLeftPointers.size > 0 ? 1 : 0);
        this.engine.setSteer(s);
      }
    };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
    window.addEventListener('pointermove', (e) => {
      if (this.wheelPointerId === e.pointerId) {
        const delta = e.clientX - this.wheelCenterX;
        const normalized = Math.max(-1, Math.min(1, delta / 52));
        this.engine.setSteer(normalized);
      }
    });
  }

  public update(snap: HudSnapshot): void {
    this.latestSnapshot = snap;
    this.radarFlashEl.style.opacity = String(snap.radarFlashAlpha);

    // Structural render key prevents tearing down active touch elements every frame
    const key = [
      snap.screen,
      snap.screen === 'garage' ? this.garageTab : '',
      snap.save.selectedTaxi,
      snap.save.ownedTaxis.length,
      snap.save.ornament,
      snap.save.horn,
      snap.save.settings.steerMode,
      snap.save.settings.cameraMode,
      snap.save.settings.shift,
      snap.save.settings.quality,
      snap.save.settings.laneAssist,
      snap.save.settings.muted,
      snap.save.settings.haptics,
      snap.gearMode,
      snap.district.id,
      snap.fare ? 'f' + snap.fare.id : 'nofare',
      snap.pendingDispatch?.id ?? '',
      snap.activeDialogue?.id ?? '',
      snap.activeSubtitle?.text ?? '',
      snap.notification?.id ?? '',
      snap.contextAction.type,
      snap.contextAction.label,
      snap.radarAheadMeters !== null ? Math.round(snap.radarAheadMeters / 15) : -1,
      snap.makasCombo,
      snap.outOfFuelPrompt ? 'oof' : '',
      snap.screen === 'missions' ? snap.missions.map((m) => `${m.progress}:${m.claimed}`).join(',') : '',
      snap.screen === 'garage' ? `${snap.cash}:${JSON.stringify(snap.save.upgrades[snap.save.selectedTaxi])}` : '',
    ].join('|');

    if (key !== this.lastRenderKey) {
      this.lastRenderKey = key;
      this.renderStructure(snap);
    }

    // Fast dynamic text/transform updates without recreating DOM
    if (snap.screen === 'playing') {
      if (this.wheelSvgEl) {
        this.wheelSvgEl.style.transform = `rotate(${(snap.steeringAngle * 72).toFixed(1)}deg)`;
      }
      if (this.speedValEl) this.speedValEl.textContent = String(snap.speedKmh);
      if (this.rpmValEl) this.rpmValEl.textContent = `${Math.round(snap.rpm)} d/dk`;
      if (this.gearValEl) this.gearValEl.textContent = snap.displayGear;
      if (this.fuelFillEl) {
        this.fuelFillEl.style.width = `${snap.fuelPct}%`;
        this.fuelFillEl.style.background =
          snap.fuelPct <= 22 ? '#ef4444' : snap.fuelPct <= 45 ? '#f59e0b' : '#22c55e';
      }
      if (this.fuelTextEl) this.fuelTextEl.textContent = `%${snap.fuelPct}`;
      if (this.cashValEl) this.cashValEl.textContent = `${snap.cash} ₺`;

      if (this.meterBoxEl && this.meterStatusEl && this.meterAmountEl && this.meterMetaEl) {
        if (snap.fare) {
          this.meterBoxEl.classList.add('occupied');
          this.meterStatusEl.textContent = snap.fare.useFixedBargain ? 'SABİT' : snap.fare.isVip ? 'VIP' : 'DOLU';
          this.meterAmountEl.textContent = `${snap.fare.meteredFare} TL`;
          this.meterMetaEl.textContent = `${snap.fare.destination} • ${snap.fare.remainingMeters}m`;
        } else {
          this.meterBoxEl.classList.remove('occupied');
          this.meterStatusEl.textContent = 'BOŞ';
          this.meterAmountEl.textContent = '0 TL';
          this.meterMetaEl.textContent = TARIFF_CONFIG[snap.shift].label;
        }
      }

      if (this.moodFillEl && this.moodTextEl && snap.fare) {
        this.moodFillEl.style.width = `${snap.fare.mood}%`;
        this.moodFillEl.style.background =
          snap.fare.mood >= 70 ? '#22c55e' : snap.fare.mood >= 45 ? '#f59e0b' : '#ef4444';
        this.moodTextEl.textContent = `${snap.fare.mood >= 70 ? 'KEYİFLİ' : snap.fare.mood >= 45 ? 'İDARE' : 'SİNİRLİ'} %${snap.fare.mood}`;
      }

      // Live timer bar on dispatch/dialogue
      if (snap.pendingDispatch) {
        const fill = this.hudOverlayEl.querySelector('.dispatch-timer-fill') as HTMLElement | null;
        if (fill) {
          const pct = Math.max(0, (snap.pendingDispatch.remainingSec / snap.pendingDispatch.maxSec) * 100);
          fill.style.width = `${pct}%`;
        }
      }
    }
  }

  private renderStructure(snap: HudSnapshot): void {
    this.wheelSvgEl = null;
    this.speedValEl = null;
    this.rpmValEl = null;
    this.gearValEl = null;
    this.fuelFillEl = null;
    this.fuelTextEl = null;
    this.cashValEl = null;
    this.meterBoxEl = null;
    this.meterStatusEl = null;
    this.meterAmountEl = null;
    this.meterMetaEl = null;
    this.moodFillEl = null;
    this.moodTextEl = null;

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
      this.renderPlayingHud(snap);
    }
  }

  private renderMenu(snap: HudSnapshot): void {
    const shiftButtons = (['day', 'sunset', 'night'] as ShiftTime[])
      .map(
        (sh) => `
      <button class="shift-btn ${snap.shift === sh ? 'active' : ''}" data-shift="${sh}">
        <div>${SHIFT_META[sh].badge} ${SHIFT_META[sh].label}</div>
        <div style="font-size:9px;opacity:.85">${sh === 'night' ? '+%30 Tarife' : sh === 'sunset' ? '+%10' : 'Normal'}</div>
      </button>`,
      )
      .join('');

    const unclaimed = snap.missions.filter((m) => !m.claimed && m.progress >= m.target).length;

    this.hudOverlayEl.innerHTML = `
      <div class="left-brand">
        <div class="game-title">TAKSİCİ: SARI HAT</div>
        <div class="game-subtitle">Özgün 3D Şehir • Taksimetre • Telsiz Çağrı</div>
        <div class="checker-strip" style="margin-top:6px;max-width:260px"></div>
      </div>
      <div class="stats-strip">
        <div class="pill cash">💵 ${snap.cash} ₺</div>
        <div class="pill rating">★ ${snap.avgRating.toFixed(1)}</div>
        <div class="pill">🎖 ${esc(snap.rankTitle)}</div>
      </div>
      <div class="screen-split">
        <div class="panel-right">
          <div class="panel-header">
            <h2>TAKSİ DURAĞI</h2>
            <span class="pill" style="font-size:10px;padding:3px 7px">${esc(snap.save.plateText)}</span>
          </div>
          <div style="font-size:11px;color:#cbd5e1;font-weight:700">Vardiya Seç</div>
          <div class="shift-row">${shiftButtons}</div>
          <button class="btn-primary" id="btn-play">▶ SEFERE ÇIK</button>
          <div class="menu-grid">
            <button class="btn-secondary" id="btn-garage">🚖 Garaj</button>
            <button class="btn-secondary" id="btn-missions">🏆 Görevler ${unclaimed > 0 ? `(${unclaimed})` : ''}</button>
            <button class="btn-secondary" id="btn-settings">⚙ Ayarlar</button>
            <button class="btn-secondary" id="btn-mute">${snap.save.settings.muted ? '🔇 Ses Kapalı' : '🔊 Ses Açık'}</button>
          </div>
          <div style="margin-top:auto;font-size:10px;color:#94a3b8;text-align:center">
            ${snap.save.totalRides} Sefer • En İyi Makas x${snap.save.bestMakasCombo}
          </div>
        </div>
      </div>
    `;

    this.hudOverlayEl.querySelectorAll('[data-shift]').forEach((btn) => {
      btn.addEventListener('click', () => this.engine.setShift(btn.getAttribute('data-shift') as ShiftTime));
    });
    this.hudOverlayEl.querySelector('#btn-play')?.addEventListener('click', () => this.engine.startNewDrive());
    this.hudOverlayEl.querySelector('#btn-garage')?.addEventListener('click', () => this.engine.setScreen('garage'));
    this.hudOverlayEl.querySelector('#btn-missions')?.addEventListener('click', () => this.engine.setScreen('missions'));
    this.hudOverlayEl.querySelector('#btn-settings')?.addEventListener('click', () => this.engine.setScreen('settings'));
    this.hudOverlayEl.querySelector('#btn-mute')?.addEventListener('click', () => this.engine.toggleMute());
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
          ${ORNAMENTS.map(
            (o) => `
            <button class="toggle-chip ${snap.save.ornament === o.id ? 'active' : ''}" data-orn="${o.id}">
              ${o.icon} ${esc(o.label)}
            </button>`,
          ).join('')}
        </div>
        <div style="font-size:11px;font-weight:800;color:#cbd5e1;margin-top:4px">Korna Sesi (Dokun & Dinle)</div>
        <div class="tab-row">
          ${HORNS.map(
            (h) => `
            <button class="toggle-chip ${snap.save.horn === h.id ? 'active' : ''}" data-horn="${h.id}">
              ${esc(h.label)}
            </button>`,
          ).join('')}
        </div>
      `;
    }

    this.hudOverlayEl.innerHTML = `
      <div class="left-brand">
        <div class="game-title" style="font-size:26px">GARAJ &amp; MODİFİYE</div>
        <div class="game-subtitle">Canlı 3D Önizleme</div>
      </div>
      <div class="stats-strip">
        <div class="pill cash">💵 ${snap.cash} ₺</div>
        <div class="pill">${esc(snap.save.plateText)}</div>
      </div>
      <div class="screen-split">
        <div class="panel-right wide">
          <div class="panel-header">
            <h2>TAKSİ FİLOSU</h2>
            <button class="btn-secondary" id="btn-back" style="padding:5px 10px">← Geri</button>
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

    this.hudOverlayEl.querySelector('#btn-back')?.addEventListener('click', () => this.engine.setScreen('menu'));
    this.hudOverlayEl.querySelectorAll('[data-gtab]').forEach((b) => {
      b.addEventListener('click', () => {
        this.garageTab = b.getAttribute('data-gtab') as GarageTab;
        this.renderGarage(this.latestSnapshot!);
      });
    });
    this.hudOverlayEl.querySelectorAll('[data-taxi]').forEach((b) => {
      b.addEventListener('click', () =>
        this.engine.buyOrSelectTaxi(b.getAttribute('data-taxi') as typeof selectedId),
      );
    });
    this.hudOverlayEl.querySelectorAll('[data-up]').forEach((b) => {
      b.addEventListener('click', () =>
        this.engine.buyUpgrade(b.getAttribute('data-up') as UpgradeKey),
      );
    });
    this.hudOverlayEl.querySelectorAll('[data-orn]').forEach((b) => {
      b.addEventListener('click', () =>
        this.engine.selectOrnament(b.getAttribute('data-orn') as typeof snap.save.ornament),
      );
    });
    this.hudOverlayEl.querySelectorAll('[data-horn]').forEach((b) => {
      b.addEventListener('click', () =>
        this.engine.selectHorn(b.getAttribute('data-horn') as typeof snap.save.horn),
      );
    });
    this.hudOverlayEl.querySelector('#btn-save-plate')?.addEventListener('click', () => {
      const input = this.hudOverlayEl.querySelector('#plate-input') as HTMLInputElement | null;
      if (input) this.engine.setPlateText(input.value);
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

    this.hudOverlayEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="panel-header">
            <h2>🏆 GÜNLÜK GÖREVLER</h2>
            <button class="btn-secondary" id="btn-close">Kapat</button>
          </div>
          <div class="checker-strip"></div>
          ${cards}
          <div style="font-size:11px;color:#cbd5e1;text-align:center">
            Rütbe: <strong>${esc(snap.rankTitle)}</strong> • Toplam Kazanç: <strong>${snap.save.totalEarnings} ₺</strong>
          </div>
        </div>
      </div>`;

    this.hudOverlayEl.querySelector('#btn-close')?.addEventListener('click', () => this.engine.setScreen('menu'));
    this.hudOverlayEl.querySelectorAll('[data-claim]').forEach((b) => {
      b.addEventListener('click', () => this.engine.claimMission(b.getAttribute('data-claim')!));
    });
  }

  private renderSettings(snap: HudSnapshot): void {
    const s = snap.save.settings;
    this.hudOverlayEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="panel-header">
            <h2>⚙ AYARLAR</h2>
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

    this.hudOverlayEl.querySelector('#btn-close')?.addEventListener('click', () => this.engine.setScreen('menu'));
    this.hudOverlayEl.querySelectorAll('[data-q]').forEach((b) => {
      b.addEventListener('click', () =>
        this.engine.updateSettings({ quality: b.getAttribute('data-q') as QualityLevel }),
      );
    });
    this.hudOverlayEl.querySelectorAll('[data-sm]').forEach((b) => {
      b.addEventListener('click', () =>
        this.engine.updateSettings({ steerMode: b.getAttribute('data-sm') as 'wheel' | 'buttons' }),
      );
    });
    this.hudOverlayEl.querySelector('#btn-lane')?.addEventListener('click', () =>
      this.engine.updateSettings({ laneAssist: !s.laneAssist }),
    );
    this.hudOverlayEl.querySelector('#btn-hap')?.addEventListener('click', () =>
      this.engine.updateSettings({ haptics: !s.haptics }),
    );
    this.hudOverlayEl.querySelector('#btn-snd')?.addEventListener('click', () => this.engine.toggleMute());
  }

  private renderPaused(snap: HudSnapshot): void {
    this.hudOverlayEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" style="width:min(340px,80vw);text-align:center">
          <h2 style="color:#facc15;font-size:20px">DURAKLATILDI</h2>
          <div class="checker-strip"></div>
          <div style="font-size:12px;color:#cbd5e1">${esc(snap.district.name)} • Kasa: <strong>${snap.cash} ₺</strong></div>
          <button class="btn-primary" id="btn-resume">▶ DEVAM ET</button>
          <div class="menu-grid">
            <button class="btn-secondary" id="btn-restart">↻ Yeniden</button>
            <button class="btn-secondary" id="btn-settings">⚙ Ayarlar</button>
          </div>
          <button class="btn-secondary" id="btn-home">🏠 Ana Menüye Dön</button>
        </div>
      </div>`;

    this.hudOverlayEl.querySelector('#btn-resume')?.addEventListener('click', () => this.engine.setScreen('playing'));
    this.hudOverlayEl.querySelector('#btn-restart')?.addEventListener('click', () => this.engine.startNewDrive());
    this.hudOverlayEl.querySelector('#btn-settings')?.addEventListener('click', () => this.engine.setScreen('settings'));
    this.hudOverlayEl.querySelector('#btn-home')?.addEventListener('click', () => this.engine.setScreen('menu'));
  }

  private renderReceipt(snap: HudSnapshot): void {
    const r = snap.receipt;
    if (!r) return;
    const starStr = '★'.repeat(Math.round(r.stars)) + '☆'.repeat(Math.max(0, 5 - Math.round(r.stars)));
    this.hudOverlayEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" style="width:min(390px,86vw)">
          <div class="panel-header">
            <h2>🧾 SEFER FİŞİ</h2>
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
          <button class="btn-primary" id="btn-next-ride">YENİ YOLCU ARA ▶</button>
        </div>
      </div>`;

    this.hudOverlayEl.querySelector('#btn-next-ride')?.addEventListener('click', () => this.engine.closeReceipt());
  }

  private renderPlayingHud(snap: HudSnapshot): void {
    const isCockpit = snap.cameraMode === 'cockpit';
    const fare = snap.fare;

    const dispatchHtml = snap.pendingDispatch
      ? `
        <div class="dispatch-card">
          <div class="dispatch-head">
            <span>📻 TELSİZ ÇAĞRI ${snap.pendingDispatch.isVip ? '• VIP' : ''}</span>
            <span>${ARCHETYPE_INFO[snap.pendingDispatch.archetype].icon} ${ARCHETYPE_INFO[snap.pendingDispatch.archetype].label}</span>
          </div>
          <div class="dispatch-title">${esc(snap.pendingDispatch.passengerName)}</div>
          <div class="dispatch-sub">→ ${esc(snap.pendingDispatch.destination)} (${snap.pendingDispatch.distanceMeters}m)${snap.pendingDispatch.bonusTip > 0 ? ` • +${snap.pendingDispatch.bonusTip}₺` : ''}</div>
          <div class="dispatch-timer"><div class="dispatch-timer-fill" style="width:${(snap.pendingDispatch.remainingSec / snap.pendingDispatch.maxSec) * 100}%"></div></div>
          <div class="dispatch-actions">
            <button class="btn-accept" id="btn-disp-ok">KABUL</button>
            ${snap.pendingDispatch.bargainFare !== null ? `<button class="btn-bargain" id="btn-disp-bg">${snap.pendingDispatch.bargainFare}₺ SABİT</button>` : ''}
            <button class="btn-pass" id="btn-disp-no">PAS</button>
          </div>
        </div>`
      : '';

    const dialogueHtml = snap.activeDialogue
      ? `
        <div class="dialogue-card">
          <div class="dialogue-speaker">💬 ${esc(snap.activeDialogue.speaker)}</div>
          <div class="dialogue-q">“${esc(snap.activeDialogue.question)}”</div>
          <div class="dialogue-opts">
            ${snap.activeDialogue.options
              .map((o) => `<button data-dopt="${o.id}">${esc(o.label)}</button>`)
              .join('')}
          </div>
        </div>`
      : '';

    const alertsHtml = snap.activeDialogue
      ? ''
      : `
      <div class="floating-alerts">
        ${snap.radarAheadMeters !== null ? `<div class="radar-pill">📷 RADAR ${snap.radarAheadMeters}m • MAX ${snap.speedLimit}</div>` : ''}
        ${snap.makasCombo >= 2 && snap.makasTimer > 0 ? `<div class="makas-badge">🔥 MAKAS x${snap.makasCombo}</div>` : ''}
        ${
          snap.notification
            ? `<div class="toast-banner ${snap.notification.kind}">
                <div>${esc(snap.notification.text)}</div>
                ${snap.notification.subtext ? `<div class="toast-sub">${esc(snap.notification.subtext)}</div>` : ''}
              </div>`
            : ''
        }
      </div>`;

    const steerControlHtml =
      snap.save.settings.steerMode === 'wheel'
        ? `
          <div class="wheel-pad" id="wheel-pad">
            <svg class="wheel-svg" id="wheel-svg" viewBox="0 0 120 120" aria-label="Direksiyon">
              <circle cx="60" cy="60" r="48" fill="none" stroke="#1e293b" stroke-width="14"/>
              <circle cx="60" cy="60" r="48" fill="none" stroke="#64748b" stroke-width="9"/>
              <rect x="54" y="5" width="12" height="15" rx="3" fill="#facc15"/>
              <line x1="16" y1="60" x2="104" y2="60" stroke="#475569" stroke-width="11" stroke-linecap="round"/>
              <line x1="60" y1="60" x2="60" y2="104" stroke="#475569" stroke-width="11" stroke-linecap="round"/>
              <circle cx="60" cy="60" r="15" fill="#0f172a" stroke="#facc15" stroke-width="3"/>
              <text x="60" y="64" text-anchor="middle" fill="#facc15" font-size="9" font-weight="900">TKS</text>
            </svg>
          </div>`
        : `
          <div class="steer-buttons">
            <button class="steer-btn" id="btn-steer-l">◀</button>
            <button class="steer-btn" id="btn-steer-r">▶</button>
          </div>`;

    const ctxBtnHtml =
      snap.contextAction.type !== 'none'
        ? `<button class="context-btn ${snap.contextAction.type}" id="btn-context">${esc(snap.contextAction.label)}</button>`
        : '';

    const oofHtml = snap.outOfFuelPrompt
      ? `
        <div class="fuel-rescue">
          <div style="font-size:15px;font-weight:900;color:#ef4444">⛽ YAKIT BİTTİ!</div>
          <div style="font-size:12px;color:#cbd5e1;margin-top:4px">Yol yardımı bidon getirsin mi?</div>
          <button id="btn-rescue">90 ₺ • %45 YAKIT AL</button>
        </div>`
      : '';

    this.hudOverlayEl.innerHTML = `
      ${isCockpit ? '<div class="glance-zone left" id="glance-l"></div><div class="glance-zone right" id="glance-r"></div>' : ''}
      <div class="hud-top">
        <div class="hud-group">
          <div class="pill cash" id="cash-val">${snap.cash} ₺</div>
          <div class="pill rating">★ ${snap.avgRating.toFixed(1)}</div>
          ${
            fare
              ? `<div class="pill mood">
                  <span id="mood-text">${fare.mood >= 70 ? 'KEYİFLİ' : 'İDARE'} %${fare.mood}</span>
                  <div class="mini-bar"><div class="mini-bar-fill" id="mood-fill" style="width:${fare.mood}%;background:#22c55e"></div></div>
                </div>`
              : `<div class="pill">${esc(snap.district.shortName)}</div>`
          }
        </div>

        <div class="taximeter-pill ${fare ? 'occupied' : ''}" id="meter-box">
          <span class="taximeter-status" id="meter-status">${fare ? (fare.useFixedBargain ? 'SABİT' : fare.isVip ? 'VIP' : 'DOLU') : 'BOŞ'}</span>
          <span class="taximeter-val" id="meter-val">${fare ? fare.meteredFare : 0} TL</span>
          <span class="taximeter-meta" id="meter-meta">${fare ? `${esc(fare.destination)} • ${fare.remainingMeters}m` : TARIFF_CONFIG[snap.shift].label}</span>
        </div>

        <div class="hud-group">
          <div class="pill">
            <span>⛽</span>
            <div class="mini-bar"><div class="mini-bar-fill" id="fuel-fill" style="width:${snap.fuelPct}%;background:#22c55e"></div></div>
            <span id="fuel-text">%${snap.fuelPct}</span>
          </div>
          <button class="hud-icon-btn accent" id="btn-cam">📷 ${isCockpit ? 'DIŞ' : 'İÇ'}</button>
          <button class="hud-icon-btn" id="btn-pause">⏸</button>
        </div>
      </div>

      ${alertsHtml}
      ${dispatchHtml}
      ${dialogueHtml}
      ${oofHtml}

      ${
        snap.activeSubtitle
          ? `<div class="subtitle-pill" style="color:${snap.activeSubtitle.color ?? '#fff'}">
              <strong>${esc(snap.activeSubtitle.speaker)}:</strong> ${esc(snap.activeSubtitle.text)}
            </div>`
          : ''
      }

      <div class="controls-left">
        ${steerControlHtml}
        <div class="speed-box">
          <div>
            <div class="speed-num" id="speed-val">${snap.speedKmh}</div>
            <div class="speed-unit">KM/H<br/><span id="rpm-val">${Math.round(snap.rpm)} d/dk</span></div>
          </div>
          <div class="gear-badge" id="gear-val">${snap.displayGear}</div>
        </div>
      </div>

      <div class="controls-right">
        <div class="aux-stack">
          ${ctxBtnHtml}
          <div class="aux-row">
            <button class="aux-btn ${snap.gearMode === 'R' ? 'gear-r' : ''}" id="btn-gear">VİTES ${snap.gearMode}</button>
            <button class="aux-btn" id="btn-flash">💡 SELEKTÖR</button>
          </div>
          <button class="aux-btn" id="btn-horn">📢 KORNA</button>
        </div>
        <button class="pedal-btn pedal-brake" id="btn-brake"><span>▼</span><span>FREN</span></button>
        <button class="pedal-btn pedal-gas" id="btn-gas"><span>▲</span><span>GAZ</span></button>
      </div>
    `;

    // Cache fast nodes
    this.wheelSvgEl = this.hudOverlayEl.querySelector('#wheel-svg');
    this.speedValEl = this.hudOverlayEl.querySelector('#speed-val');
    this.rpmValEl = this.hudOverlayEl.querySelector('#rpm-val');
    this.gearValEl = this.hudOverlayEl.querySelector('#gear-val');
    this.fuelFillEl = this.hudOverlayEl.querySelector('#fuel-fill');
    this.fuelTextEl = this.hudOverlayEl.querySelector('#fuel-text');
    this.cashValEl = this.hudOverlayEl.querySelector('#cash-val');
    this.meterBoxEl = this.hudOverlayEl.querySelector('#meter-box');
    this.meterStatusEl = this.hudOverlayEl.querySelector('#meter-status');
    this.meterAmountEl = this.hudOverlayEl.querySelector('#meter-val');
    this.meterMetaEl = this.hudOverlayEl.querySelector('#meter-meta');
    this.moodFillEl = this.hudOverlayEl.querySelector('#mood-fill');
    this.moodTextEl = this.hudOverlayEl.querySelector('#mood-text');

    // Bind controls with independent pointer tracking
    const wheelPad = this.hudOverlayEl.querySelector('#wheel-pad') as HTMLElement | null;
    wheelPad?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.wheelPointerId = e.pointerId;
      const rect = wheelPad.getBoundingClientRect();
      this.wheelCenterX = rect.left + rect.width / 2;
      this.engine.setSteer(Math.max(-1, Math.min(1, (e.clientX - this.wheelCenterX) / 52)));
    });

    const steerL = this.hudOverlayEl.querySelector('#btn-steer-l');
    const steerR = this.hudOverlayEl.querySelector('#btn-steer-r');
    steerL?.addEventListener('pointerdown', (e) => {
      const pe = e as PointerEvent;
      pe.preventDefault();
      this.btnLeftPointers.add(pe.pointerId);
      this.engine.setSteer(-1);
    });
    steerR?.addEventListener('pointerdown', (e) => {
      const pe = e as PointerEvent;
      pe.preventDefault();
      this.btnRightPointers.add(pe.pointerId);
      this.engine.setSteer(1);
    });

    const gasBtn = this.hudOverlayEl.querySelector('#btn-gas');
    gasBtn?.addEventListener('pointerdown', (e) => {
      const pe = e as PointerEvent;
      pe.preventDefault();
      this.gasPointers.add(pe.pointerId);
      gasBtn.classList.add('active');
      this.engine.setThrottle(1);
    });
    gasBtn?.addEventListener('pointerup', () => gasBtn.classList.remove('active'));
    gasBtn?.addEventListener('pointercancel', () => gasBtn.classList.remove('active'));

    const brakeBtn = this.hudOverlayEl.querySelector('#btn-brake');
    brakeBtn?.addEventListener('pointerdown', (e) => {
      const pe = e as PointerEvent;
      pe.preventDefault();
      this.brakePointers.add(pe.pointerId);
      brakeBtn.classList.add('active');
      this.engine.setBrake(1);
    });
    brakeBtn?.addEventListener('pointerup', () => brakeBtn.classList.remove('active'));
    brakeBtn?.addEventListener('pointercancel', () => brakeBtn.classList.remove('active'));

    // Side-mirror glance hold zones
    const glL = this.hudOverlayEl.querySelector('#glance-l');
    const glR = this.hudOverlayEl.querySelector('#glance-r');
    glL?.addEventListener('pointerdown', () => this.engine.setGlance(-1));
    glL?.addEventListener('pointerup', () => this.engine.setGlance(0));
    glL?.addEventListener('pointercancel', () => this.engine.setGlance(0));
    glL?.addEventListener('pointerleave', () => this.engine.setGlance(0));
    glR?.addEventListener('pointerdown', () => this.engine.setGlance(1));
    glR?.addEventListener('pointerup', () => this.engine.setGlance(0));
    glR?.addEventListener('pointercancel', () => this.engine.setGlance(0));
    glR?.addEventListener('pointerleave', () => this.engine.setGlance(0));

    this.hudOverlayEl.querySelector('#btn-cam')?.addEventListener('click', () => this.engine.toggleCamera());
    this.hudOverlayEl.querySelector('#btn-pause')?.addEventListener('click', () => this.engine.setScreen('paused'));
    this.hudOverlayEl.querySelector('#btn-horn')?.addEventListener('click', () => this.engine.honk());
    this.hudOverlayEl.querySelector('#btn-flash')?.addEventListener('click', () => this.engine.flashLights());
    this.hudOverlayEl.querySelector('#btn-gear')?.addEventListener('click', () => this.engine.toggleGear());
    this.hudOverlayEl.querySelector('#btn-context')?.addEventListener('click', () => this.engine.triggerContextAction());
    this.hudOverlayEl.querySelector('#btn-rescue')?.addEventListener('click', () => this.engine.buyEmergencyFuel());

    this.hudOverlayEl.querySelector('#btn-disp-ok')?.addEventListener('click', () => this.engine.acceptDispatch(false));
    this.hudOverlayEl.querySelector('#btn-disp-bg')?.addEventListener('click', () => this.engine.acceptDispatch(true));
    this.hudOverlayEl.querySelector('#btn-disp-no')?.addEventListener('click', () => this.engine.rejectDispatch());

    this.hudOverlayEl.querySelectorAll('[data-dopt]').forEach((b) => {
      b.addEventListener('click', () => this.engine.pickDialogueOption(b.getAttribute('data-dopt')!));
    });
  }
}
