import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export class TextureFactory {
  private cache = new Map<string, THREE.CanvasTexture>();
  private taksimetreCtx: CanvasRenderingContext2D;
  public readonly taksimetreTexture: THREE.CanvasTexture;
  private lastTaksimetreKey = '';

  constructor(private maxAnisotropy = 4) {
    const [tc, tctx] = makeCanvas(256, 96);
    this.taksimetreCtx = tctx;
    this.taksimetreTexture = new THREE.CanvasTexture(tc);
    this.taksimetreTexture.colorSpace = THREE.SRGBColorSpace;
    this.taksimetreTexture.minFilter = THREE.LinearFilter;
    this.updateTaksimetre(0, 'BOŞ', 'GÜNDÜZ');
  }

  private finalize(key: string, canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    if (repeatX > 1 || repeatY > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    this.cache.set(key, tex);
    return tex;
  }

  getRoadTexture(withCrosswalk = false): THREE.CanvasTexture {
    const key = withCrosswalk ? 'road_zebra' : 'road_plain';
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(512, 512);
    // Crisp dark asphalt with subtle noise
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 420; i++) {
      const x = (i * 97) % 512;
      const y = (i * 193) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.08)';
      ctx.fillRect(x, y, 4, 8);
    }

    // Outer shoulder solid white lines
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(10, 0, 10, 512);
    ctx.fillRect(492, 0, 10, 512);

    // 3 lanes => dashed dividers at 1/3 (170) and 2/3 (342)
    ctx.fillStyle = '#F8FAFC';
    for (let y = 16; y < 512; y += 96) {
      ctx.fillRect(166, y, 10, 52);
      ctx.fillRect(336, y, 10, 52);
    }

    // Subtle yellow center tint dots for street feel
    ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
    for (let y = 78; y < 512; y += 96) {
      ctx.fillRect(168, y, 6, 8);
    }

    if (withCrosswalk) {
      ctx.fillStyle = '#F8FAFC';
      for (let x = 36; x < 476; x += 48) {
        ctx.fillRect(x, 200, 30, 112);
      }
    }

    return this.finalize(key, c);
  }

  getCurbTexture(): THREE.CanvasTexture {
    const key = 'curb';
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(256, 32);
    for (let x = 0; x < 256; x += 64) {
      ctx.fillStyle = (x / 64) % 2 === 0 ? '#DC2626' : '#F8FAFC';
      ctx.fillRect(x, 0, 64, 32);
    }
    return this.finalize(key, c, 10, 1);
  }

  getSidewalkTexture(): THREE.CanvasTexture {
    const key = 'sidewalk';
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    return this.finalize(key, c, 2, 12);
  }

  getTaxiCheckerTexture(): THREE.CanvasTexture {
    const key = 'checker';
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(128, 32);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 8; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#0F172A' : '#FACC15';
        ctx.fillRect(col * 16, row * 16, 16, 16);
      }
    }
    return this.finalize(key, c, 2, 1);
  }

  getDashClothTexture(): THREE.CanvasTexture {
    const key = 'dash_cloth';
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(256, 64);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 0, 256, 64);
    const colors = ['#FACC15', '#EF4444', '#38BDF8', '#F8FAFC', '#0F172A'];
    for (let x = 0; x < 256; x += 16) {
      for (let y = 0; y < 64; y += 16) {
        ctx.fillStyle = colors[((x / 16) + (y / 16)) % colors.length];
        ctx.fillRect(x, y, 16, 16);
      }
    }
    ctx.fillStyle = 'rgba(15,23,42,0.28)';
    ctx.fillRect(0, 0, 256, 64);
    return this.finalize(key, c, 2, 1);
  }

  getBuildingFacadeTexture(wallColor: string, night: boolean, cols = 4, rows = 6): THREE.CanvasTexture {
    const key = `bldg_${wallColor}_${night ? 'n' : 'd'}_${cols}_${rows}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(256, 384);
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, 256, 384);

    // Subtle horizontal floor bands
    ctx.fillStyle = 'rgba(15,23,42,0.08)';
    const stepY = 384 / rows;
    const stepX = 256 / cols;
    for (let r = 0; r < rows; r++) {
      ctx.fillRect(0, r * stepY, 256, 6);
      for (let col = 0; col < cols; col++) {
        const wx = col * stepX + 12;
        const wy = r * stepY + 14;
        const ww = stepX - 24;
        const wh = stepY - 26;
        // Frame
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
        // Glass
        const lit = night && ((r * 7 + col * 13 + wallColor.charCodeAt(1)) % 3 !== 0);
        if (lit) {
          ctx.fillStyle = (r + col) % 2 === 0 ? '#FEF08A' : '#FDE68A';
        } else {
          ctx.fillStyle = night ? '#1E293B' : '#38BDF8';
        }
        ctx.fillRect(wx, wy, ww, wh);
        // Crossbar
        ctx.fillStyle = 'rgba(15,23,42,0.22)';
        ctx.fillRect(wx + ww / 2 - 1, wy, 2, wh);
      }
    }

    return this.finalize(key, c);
  }

  getShopSignTexture(label: string, bg: string, fg = '#FFFFFF'): THREE.CanvasTexture {
    const key = `sign_${label}_${bg}_${fg}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(256, 64);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 250, 58);
    ctx.fillStyle = fg;
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 34);
    return this.finalize(key, c);
  }

  getRoadSignTexture(line1: string, line2: string, bg = '#0284C7'): THREE.CanvasTexture {
    const key = `rsign_${line1}_${line2}_${bg}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(256, 128);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 36px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(line1, 128, 46);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#FEF08A';
    ctx.fillText(line2, 128, 90);
    return this.finalize(key, c);
  }

  getPlateTexture(plateText: string): THREE.CanvasTexture {
    const key = `plate_${plateText}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(256, 64);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(0, 0, 32, 64);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TR', 16, 46);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 60);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 32px monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(plateText, 144, 34);
    return this.finalize(key, c);
  }

  getGaugeDialTexture(label: string, maxText: string): THREE.CanvasTexture {
    const key = `dial_${label}_${maxText}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(128, 128);
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 6;
    ctx.stroke();

    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 0.78 + (i / 8) * Math.PI * 1.44;
      ctx.strokeStyle = i >= 6 ? '#DC2626' : '#0F172A';
      ctx.lineWidth = i % 2 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40);
      ctx.lineTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52);
      ctx.stroke();
    }

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 64, 88);
    ctx.fillStyle = '#DC2626';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(maxText, 64, 104);

    return this.finalize(key, c);
  }

  getRoofSignTexture(status: 'BOŞ' | 'DOLU'): THREE.CanvasTexture {
    const key = `roof_${status}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(256, 64);
    ctx.fillStyle = status === 'BOŞ' ? '#16A34A' : '#DC2626';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 56);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`TAKSİ • ${status}`, 128, 34);
    return this.finalize(key, c);
  }

  updateTaksimetre(amountTl: number, status: 'BOŞ' | 'DOLU', tariffLabel: string): void {
    const key = `${Math.round(amountTl)}|${status}|${tariffLabel}`;
    if (key === this.lastTaksimetreKey) return;
    this.lastTaksimetreKey = key;

    const ctx = this.taksimetreCtx;
    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = status === 'DOLU' ? '#EF4444' : '#22C55E';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, 250, 90);

    // Top status line
    ctx.fillStyle = status === 'DOLU' ? '#22C55E' : '#38BDF8';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(status === 'DOLU' ? 'AÇIK' : 'BOŞ', 14, 24);
    ctx.fillStyle = '#FACC15';
    ctx.textAlign = 'right';
    ctx.fillText(tariffLabel, 242, 24);

    // Digital LED amount
    ctx.fillStyle = '#EF4444';
    ctx.font = '900 44px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(amountTl).toFixed(0)} TL`, 240, 72);

    this.taksimetreTexture.needsUpdate = true;
  }

  dispose(): void {
    for (const tex of this.cache.values()) {
      tex.dispose();
    }
    this.cache.clear();
    this.taksimetreTexture.dispose();
  }
}
