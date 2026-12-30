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
    const [tc, tctx] = makeCanvas(512, 192);
    this.taksimetreCtx = tctx;
    this.taksimetreTexture = new THREE.CanvasTexture(tc);
    this.taksimetreTexture.colorSpace = THREE.SRGBColorSpace;
    this.taksimetreTexture.anisotropy = Math.min(16, this.maxAnisotropy);
    this.taksimetreTexture.generateMipmaps = true;
    this.taksimetreTexture.minFilter = THREE.LinearMipmapLinearFilter;
    this.taksimetreTexture.magFilter = THREE.LinearFilter;
    this.updateTaksimetre(0, 'BOŞ', 'GÜNDÜZ');
  }

  private finalize(
    key: string,
    canvas: HTMLCanvasElement,
    repeatX = 1,
    repeatY = 1,
    pixelCrisp = false,
  ): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(16, this.maxAnisotropy);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = pixelCrisp ? THREE.NearestFilter : THREE.LinearFilter;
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

    const [c, ctx] = makeCanvas(1024, 1024);
    ctx.imageSmoothingEnabled = false;
    // Crisp dark asphalt with sharp subtle noise
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 640; i++) {
      const x = (i * 194) % 1024;
      const y = (i * 386) % 1024;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.038)' : 'rgba(15,23,42,0.1)';
      ctx.fillRect(x, y, 6, 12);
    }

    // Outer shoulder solid white lines
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(20, 0, 20, 1024);
    ctx.fillRect(984, 0, 20, 1024);

    // 3 lanes => dashed dividers at 1/3 and 2/3
    ctx.fillStyle = '#F8FAFC';
    for (let y = 32; y < 1024; y += 192) {
      ctx.fillRect(332, y, 20, 104);
      ctx.fillRect(672, y, 20, 104);
    }

    // Subtle yellow center accent blocks
    ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
    for (let y = 156; y < 1024; y += 192) {
      ctx.fillRect(336, y, 12, 16);
    }

    if (withCrosswalk) {
      ctx.fillStyle = '#F8FAFC';
      for (let x = 72; x < 952; x += 96) {
        ctx.fillRect(x, 400, 60, 224);
      }
    }

    return this.finalize(key, c, 1, 1, false);
  }

  getCurbTexture(): THREE.CanvasTexture {
    const key = 'curb';
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(512, 64);
    ctx.imageSmoothingEnabled = false;
    for (let x = 0; x < 512; x += 128) {
      ctx.fillStyle = (x / 128) % 2 === 0 ? '#DC2626' : '#F8FAFC';
      ctx.fillRect(x, 0, 128, 64);
      ctx.fillStyle = 'rgba(15,23,42,0.12)';
      ctx.fillRect(x, 54, 128, 10);
    }
    return this.finalize(key, c, 10, 1, true);
  }

  getSidewalkTexture(): THREE.CanvasTexture {
    const key = 'sidewalk';
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(512, 512);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, 0, 512, 512);
    // Crisp checkered stone contrast + dark grout lines
    for (let gx = 0; gx < 512; gx += 128) {
      for (let gy = 0; gy < 512; gy += 128) {
        if (((gx + gy) / 128) % 2 === 0) {
          ctx.fillStyle = '#D5DEE8';
          ctx.fillRect(gx, gy, 128, 128);
        }
      }
    }
    ctx.fillStyle = '#64748B';
    for (let i = 0; i <= 512; i += 128) {
      ctx.fillRect(Math.max(0, i - 3), 0, 6, 512);
      ctx.fillRect(0, Math.max(0, i - 3), 512, 6);
    }
    return this.finalize(key, c, 2, 12, true);
  }

  getTaxiCheckerTexture(): THREE.CanvasTexture {
    const key = 'checker';
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(256, 64);
    ctx.imageSmoothingEnabled = false;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 8; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#0F172A' : '#FACC15';
        ctx.fillRect(col * 32, row * 32, 32, 32);
      }
    }
    return this.finalize(key, c, 2, 1, true);
  }

  getDashClothTexture(): THREE.CanvasTexture {
    const key = 'dash_cloth';
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(512, 128);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 0, 512, 128);
    const colors = ['#FACC15', '#EF4444', '#38BDF8', '#F8FAFC', '#0F172A'];
    for (let x = 0; x < 512; x += 32) {
      for (let y = 0; y < 128; y += 32) {
        ctx.fillStyle = colors[((x / 32) + (y / 32)) % colors.length];
        ctx.fillRect(x, y, 32, 32);
        ctx.fillStyle = 'rgba(15,23,42,0.18)';
        ctx.fillRect(x, y + 26, 32, 6);
      }
    }
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.fillRect(0, 0, 512, 128);
    return this.finalize(key, c, 2, 1, true);
  }

  getBuildingFacadeTexture(wallColor: string, night: boolean, cols = 4, rows = 6): THREE.CanvasTexture {
    const key = `bldg_${wallColor}_${night ? 'n' : 'd'}_${cols}_${rows}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(512, 768);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, 512, 768);

    // Crisp roof cornice band
    ctx.fillStyle = 'rgba(15,23,42,0.25)';
    ctx.fillRect(0, 0, 512, 18);

    const stepY = 768 / rows;
    const stepX = 512 / cols;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = 'rgba(15,23,42,0.12)';
      ctx.fillRect(0, Math.round(r * stepY), 512, 10);
      for (let col = 0; col < cols; col++) {
        const wx = Math.round(col * stepX + 24);
        const wy = Math.round(r * stepY + 28);
        const ww = Math.round(stepX - 48);
        const wh = Math.round(stepY - 52);
        // Dark outer recess & crisp frame
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(wx - 8, wy - 8, ww + 16, wh + 16);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
        // Window sill
        ctx.fillStyle = '#475569';
        ctx.fillRect(wx - 8, wy + wh + 2, ww + 16, 8);
        // Glass
        const lit = night && ((r * 7 + col * 13 + wallColor.charCodeAt(1)) % 3 !== 0);
        if (lit) {
          ctx.fillStyle = (r + col) % 2 === 0 ? '#FEF08A' : '#FDE68A';
        } else {
          ctx.fillStyle = night ? '#1E293B' : '#38BDF8';
        }
        ctx.fillRect(wx, wy, ww, wh);
        // Subtle crisp diagonal glass glint
        if (!night) {
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(wx + 6, wy + 6, Math.max(8, Math.round(ww * 0.22)), Math.max(8, Math.round(wh * 0.35)));
        }
        // Crossbar
        ctx.fillStyle = 'rgba(15,23,42,0.38)';
        ctx.fillRect(Math.round(wx + ww / 2 - 2), wy, 4, wh);
        ctx.fillRect(wx, Math.round(wy + wh * 0.56), ww, 4);
      }
    }

    return this.finalize(key, c, 1, 1, true);
  }

  getShopSignTexture(label: string, bg: string, fg = '#FFFFFF'): THREE.CanvasTexture {
    const key = `sign_${label}_${bg}_${fg}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(512, 128);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 118);
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 488, 104);
    ctx.fillStyle = fg;
    ctx.font = '900 68px ui-monospace, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 256, 68);
    return this.finalize(key, c, 1, 1, false);
  }

  getRoadSignTexture(line1: string, line2: string, bg = '#0284C7'): THREE.CanvasTexture {
    const key = `rsign_${line1}_${line2}_${bg}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 14;
    ctx.strokeRect(12, 12, 488, 232);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 72px ui-monospace, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(line1, 256, 92);
    ctx.font = '900 52px ui-monospace, system-ui, sans-serif';
    ctx.fillStyle = '#FEF08A';
    ctx.fillText(line2, 256, 180);
    return this.finalize(key, c, 1, 1, false);
  }

  getPlateTexture(plateText: string): THREE.CanvasTexture {
    const key = `plate_${plateText}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(512, 128);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(0, 0, 64, 128);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 36px ui-monospace, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TR', 32, 92);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = '#0F172A';
    ctx.font = '900 64px ui-monospace, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(plateText, 288, 68);
    return this.finalize(key, c, 1, 1, false);
  }

  getGaugeDialTexture(label: string, maxText: string): THREE.CanvasTexture {
    const key = `dial_${label}_${maxText}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(128, 128, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 12;
    ctx.stroke();

    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 0.78 + (i / 8) * Math.PI * 1.44;
      ctx.strokeStyle = i >= 6 ? '#DC2626' : '#0F172A';
      ctx.lineWidth = i % 2 === 0 ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 80, 128 + Math.sin(a) * 80);
      ctx.lineTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104);
      ctx.stroke();
    }

    ctx.fillStyle = '#0F172A';
    ctx.font = '900 32px ui-monospace, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 128, 176);
    ctx.fillStyle = '#DC2626';
    ctx.font = '900 24px ui-monospace, system-ui, sans-serif';
    ctx.fillText(maxText, 128, 208);

    return this.finalize(key, c, 1, 1, false);
  }

  getRoofSignTexture(status: 'BOŞ' | 'DOLU'): THREE.CanvasTexture {
    const key = `roof_${status}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const [c, ctx] = makeCanvas(512, 128);
    ctx.fillStyle = status === 'BOŞ' ? '#16A34A' : '#DC2626';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 64px ui-monospace, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`TAKSİ • ${status}`, 256, 68);
    return this.finalize(key, c, 1, 1, false);
  }

  updateTaksimetre(amountTl: number, status: 'BOŞ' | 'DOLU', tariffLabel: string): void {
    const key = `${Math.round(amountTl)}|${status}|${tariffLabel}`;
    if (key === this.lastTaksimetreKey) return;
    this.lastTaksimetreKey = key;

    const ctx = this.taksimetreCtx;
    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = status === 'DOLU' ? '#EF4444' : '#22C55E';
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, 500, 180);

    // Top status line
    ctx.fillStyle = status === 'DOLU' ? '#22C55E' : '#38BDF8';
    ctx.font = '900 36px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(status === 'DOLU' ? 'AÇIK' : 'BOŞ', 28, 48);
    ctx.fillStyle = '#FACC15';
    ctx.textAlign = 'right';
    ctx.fillText(tariffLabel, 484, 48);

    // Digital LED amount
    ctx.fillStyle = '#EF4444';
    ctx.font = '900 88px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(amountTl).toFixed(0)} TL`, 480, 144);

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
