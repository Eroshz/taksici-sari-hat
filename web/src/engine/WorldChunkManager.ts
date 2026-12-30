import * as THREE from 'three';
import { CURB_X, DISTRICT_BY_ID, DISTRICTS, ROAD_HALF_WIDTH } from '../data/catalog';
import type { DistrictId, DistrictSpec, ShiftTime } from '../types/game';
import { roadCurveSlope, roadCurveX } from './VehiclePhysics';
import type { MeshFactory } from './MeshFactory';
import type { TextureFactory } from './TextureFactory';

export const CHUNK_LENGTH = 60;
const CHUNKS_AHEAD = 6;
const CHUNKS_BEHIND = 2;

export interface WorldChunk {
  index: number;
  districtId: DistrictId;
  group: THREE.Group;
  hasFuelStation: boolean;
  fuelWorldZ: number;
  hasRadar: boolean;
  radarWorldZ: number;
  radarLimit: number;
  radarTriggered: boolean;
  isTunnel: boolean;
}

const SHOP_POOL = [
  { label: 'BÜFE', bg: '#DC2626', awningColor: '#F8FAFC' },
  { label: 'FIRIN', bg: '#D97706', awningColor: '#FEF3C7' },
  { label: 'OTEL', bg: '#0284C7', awningColor: '#E0F2FE' },
  { label: 'HASTANE', bg: '#EF4444', awningColor: '#FFFFFF' },
  { label: 'MARKET', bg: '#16A34A', awningColor: '#DCFCE7' },
  { label: 'TAKSİ DURAĞI', bg: '#EAB308', awningColor: '#1E293B' },
  { label: 'SİMİTÇİ', bg: '#B45309', awningColor: '#FDE68A' },
];

const BUILDING_PALETTE = ['#38BDF8', '#F472B6', '#FDBA74', '#E2E8F0', '#FDE047', '#94A3B8', '#5EEAD4', '#C4B5FD'];

function seededRandom(seed: number): () => number {
  let s = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class WorldChunkManager {
  public readonly group = new THREE.Group();
  private chunks = new Map<number, WorldChunk>();
  private currentShift: ShiftTime = 'day';
  private roadMatPlain: THREE.MeshStandardMaterial;
  private roadMatZebra: THREE.MeshStandardMaterial;
  private curbMat: THREE.MeshStandardMaterial;
  private sidewalkMat: THREE.MeshStandardMaterial;
  private grassMat: THREE.MeshStandardMaterial;
  private seaMat: THREE.MeshStandardMaterial;
  private roadGeo: THREE.PlaneGeometry;
  private curbGeo: THREE.BoxGeometry;
  private sidewalkGeo: THREE.BoxGeometry;
  private groundGeo: THREE.PlaneGeometry;
  private signPostGeo: THREE.BoxGeometry;
  private signPanelGeo: THREE.PlaneGeometry;
  private districtSignGeo: THREE.PlaneGeometry;
  private signPostMat: THREE.MeshStandardMaterial;

  constructor(
    private meshes: MeshFactory,
    private textures: TextureFactory,
  ) {
    this.roadMatPlain = new THREE.MeshStandardMaterial({
      map: this.textures.getRoadTexture(false),
      roughness: 0.92,
    });
    this.roadMatZebra = new THREE.MeshStandardMaterial({
      map: this.textures.getRoadTexture(true),
      roughness: 0.92,
    });
    this.curbMat = new THREE.MeshStandardMaterial({
      map: this.textures.getCurbTexture(),
      roughness: 0.85,
    });
    this.sidewalkMat = new THREE.MeshStandardMaterial({
      map: this.textures.getSidewalkTexture(),
      roughness: 0.88,
    });
    this.grassMat = new THREE.MeshStandardMaterial({
      color: '#4ADE80',
      roughness: 0.95,
    });
    this.seaMat = new THREE.MeshStandardMaterial({
      color: '#0284C7',
      roughness: 0.3,
      metalness: 0.2,
    });

    this.roadGeo = new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, CHUNK_LENGTH + 0.4);
    this.roadGeo.rotateX(-Math.PI / 2);

    this.curbGeo = new THREE.BoxGeometry(0.42, 0.26, CHUNK_LENGTH + 0.4);
    this.sidewalkGeo = new THREE.BoxGeometry(6.5, 0.24, CHUNK_LENGTH + 0.4);
    this.groundGeo = new THREE.PlaneGeometry(140, CHUNK_LENGTH + 0.4);
    this.groundGeo.rotateX(-Math.PI / 2);
    this.signPostGeo = new THREE.BoxGeometry(0.18, 3.6, 0.18);
    this.signPanelGeo = new THREE.PlaneGeometry(2.6, 1.3);
    this.districtSignGeo = new THREE.PlaneGeometry(4.2, 1.8);
    this.signPostMat = new THREE.MeshStandardMaterial({ color: 0x334155 });
  }

  getDistrictAtWorldZ(worldZ: number): DistrictSpec {
    const travelDist = Math.max(0, -worldZ);
    const districtIdx = Math.floor(travelDist / 720) % DISTRICTS.length;
    return DISTRICTS[districtIdx];
  }

  setShift(shift: ShiftTime): void {
    if (this.currentShift === shift) return;
    this.currentShift = shift;
    this.seaMat.color.set(shift === 'night' ? '#0C4A6E' : shift === 'sunset' ? '#0369A1' : '#0284C7');
    this.grassMat.color.set(shift === 'night' ? '#14532D' : shift === 'sunset' ? '#65A30D' : '#4ADE80');
    this.clear();
  }

  clear(): void {
    for (const c of this.chunks.values()) {
      this.group.remove(c.group);
    }
    this.chunks.clear();
  }

  private buildChunk(index: number): WorldChunk {
    const night = this.currentShift === 'night';
    const worldZCenter = -index * CHUNK_LENGTH;
    const district = this.getDistrictAtWorldZ(worldZCenter);
    const rand = seededRandom(index + 17);
    const g = new THREE.Group();

    const yBias = (Math.abs(index) % 2) * 0.008;
    const withCrosswalk = district.id !== 'tunel' && index % 3 === 1;
    const roadMesh = new THREE.Mesh(this.roadGeo, withCrosswalk ? this.roadMatZebra : this.roadMatPlain);
    roadMesh.position.y = yBias;
    g.add(roadMesh);

    // Side ground
    const groundLeft = new THREE.Mesh(this.groundGeo, this.grassMat);
    groundLeft.position.set(-76, -0.05 + yBias, 0);
    g.add(groundLeft);

    const groundRight = new THREE.Mesh(
      this.groundGeo,
      district.id === 'sahil' ? this.seaMat : this.grassMat,
    );
    groundRight.position.set(76, (district.id === 'sahil' ? -0.35 : -0.05) + yBias, 0);
    g.add(groundRight);

    // Red-white painted curbs
    const curbL = new THREE.Mesh(this.curbGeo, this.curbMat);
    curbL.position.set(-CURB_X, 0.13 + yBias * 0.5, 0);
    const curbR = new THREE.Mesh(this.curbGeo, this.curbMat);
    curbR.position.set(CURB_X, 0.13 + yBias * 0.5, 0);
    g.add(curbL, curbR);

    // Sidewalks
    const swL = new THREE.Mesh(this.sidewalkGeo, this.sidewalkMat);
    swL.position.set(-CURB_X - 3.4, 0.11 + yBias * 0.5, 0);
    const swR = new THREE.Mesh(this.sidewalkGeo, this.sidewalkMat);
    swR.position.set(CURB_X + 3.4, 0.11 + yBias * 0.5, 0);
    g.add(swL, swR);

    // Street lamps on both edges
    const isTunnel = district.id === 'tunel' && Math.abs(index) % 4 >= 1 && Math.abs(index) % 4 <= 2;
    if (isTunnel) {
      g.add(this.meshes.createTunnelSegment(CHUNK_LENGTH + 0.4));
    } else {
      for (const lz of [-20, 0, 20]) {
        const lampL = this.meshes.createStreetLamp(-1, night);
        lampL.position.set(-CURB_X - 0.65, 0.12, lz);
        const lampR = this.meshes.createStreetLamp(1, night);
        lampR.position.set(CURB_X + 0.65, 0.12, lz);
        g.add(lampL, lampR);
      }
    }

    // Yellow-black bollards on sidewalk corners
    if (!isTunnel) {
      for (const bz of [-24, -12, 12, 24]) {
        const b = this.meshes.createBollard();
        b.position.set(CURB_X + 0.25, 0.2, bz);
        g.add(b);
      }
    }

    const hasFuelStation = index >= 4 && !isTunnel && index % 12 === 6;
    const hasRadar = index >= 3 && !isTunnel && !hasFuelStation && index % 7 === 3;

    if (hasFuelStation) {
      const station = this.meshes.createFuelStation();
      station.position.set(0, 0, 0);
      g.add(station);
    }

    if (hasRadar) {
      const radar = this.meshes.createRadarGate(district.speedLimit);
      radar.position.set(0, 0, 0);
      g.add(radar);
    }

    // Advance warning sign on right shoulder before radar
    if (index >= 1 && (index + 1) % 7 === 3) {
      const nextDist = this.getDistrictAtWorldZ(-(index + 1) * CHUNK_LENGTH);
      const signPost = new THREE.Group();
      const post = new THREE.Mesh(this.signPostGeo, this.signPostMat);
      post.position.y = 1.8;
      const panel = new THREE.Mesh(
        this.signPanelGeo,
        new THREE.MeshBasicMaterial({
          map: this.textures.getRoadSignTexture(`${nextDist.speedLimit}`, 'RADAR İLERİDE', '#0284C7'),
        }),
      );
      panel.position.set(0, 3.6, 0.12);
      signPost.add(post, panel);
      signPost.position.set(CURB_X + 1.8, 0.1, 14);
      g.add(signPost);
    }

    // District buildings & props
    if (!isTunnel) {
      const buildSide = (side: -1 | 1) => {
        if (side === 1 && hasFuelStation) return;
        if (side === 1 && district.id === 'sahil') {
          // Coastal promenade trees & railing posts
          for (let z = -22; z <= 22; z += 14) {
            const tree = this.meshes.createTree(rand() < 0.25);
            tree.position.set(CURB_X + 4.4, 0.12, z);
            g.add(tree);
          }
          return;
        }

        for (let z = -22; z <= 22; z += 15) {
          const w = 8 + rand() * 3.5;
          const d = 10.5 + rand() * 2.5;
          const h =
            district.id === 'havalimani'
              ? 18 + rand() * 26
              : district.id === 'carsi'
                ? 8 + rand() * 11
                : 11 + rand() * 14;
          const color =
            district.id === 'havalimani'
              ? (rand() < 0.5 ? '#38BDF8' : '#CBD5E1')
              : BUILDING_PALETTE[Math.floor(rand() * BUILDING_PALETTE.length)];
          const hasShop = district.id === 'carsi' && rand() < 0.72;
          const shop = hasShop ? SHOP_POOL[Math.floor(rand() * SHOP_POOL.length)] : undefined;
          const bldg = this.meshes.createBuilding(w, h, d, color, night, shop);
          bldg.position.set(side * (CURB_X + 5.8 + w / 2), 0.12, z);
          if (side === 1) {
            bldg.rotation.y = Math.PI;
          }
          g.add(bldg);

          // Occasional voxel tree or simit vendor cart
          if (rand() < 0.45) {
            const tree = this.meshes.createTree(rand() < 0.28);
            tree.position.set(side * (CURB_X + 2.7), 0.12, z + 6.5);
            g.add(tree);
          } else if (side === 1 && district.id === 'carsi' && rand() < 0.35) {
            const cart = this.meshes.createVendorCart();
            cart.position.set(CURB_X + 3.0, 0.2, z - 5);
            g.add(cart);
          }
        }
      };

      buildSide(-1);
      buildSide(1);

      // Periodic blue overhead/roadside district directional sign
      if (index % 5 === 2) {
        const sign = new THREE.Mesh(
          this.districtSignGeo,
          new THREE.MeshBasicMaterial({
            map: this.textures.getRoadSignTexture(district.shortName, `HIZ ${district.speedLimit}`, district.signColor),
            side: THREE.DoubleSide,
          }),
        );
        sign.position.set(-CURB_X - 0.8, 5.2, -10);
        g.add(sign);
      }
    }

    const chunk: WorldChunk = {
      index,
      districtId: district.id,
      group: g,
      hasFuelStation,
      fuelWorldZ: worldZCenter,
      hasRadar,
      radarWorldZ: worldZCenter,
      radarLimit: district.speedLimit,
      radarTriggered: false,
      isTunnel,
    };
    this.group.add(g);
    this.chunks.set(index, chunk);
    return chunk;
  }

  update(playerWorldZ: number): {
    isInTunnel: boolean;
    district: DistrictSpec;
    nearbyFuelMeters: number | null;
    radarAheadMeters: number | null;
    crossedRadar: WorldChunk | null;
  } {
    const centerIdx = Math.floor(-playerWorldZ / CHUNK_LENGTH);
    const minIdx = centerIdx - CHUNKS_BEHIND;
    const maxIdx = centerIdx + CHUNKS_AHEAD;

    // Recycle chunks outside window
    for (const [idx, chunk] of this.chunks.entries()) {
      if (idx < minIdx || idx > maxIdx) {
        this.group.remove(chunk.group);
        this.chunks.delete(idx);
      }
    }

    // Ensure all chunks in window exist
    for (let idx = minIdx; idx <= maxIdx; idx++) {
      if (!this.chunks.has(idx)) {
        this.buildChunk(idx);
      }
    }

    const playerCurveX = roadCurveX(playerWorldZ);
    let isInTunnel = false;
    let nearbyFuelMeters: number | null = null;
    let radarAheadMeters: number | null = null;
    let crossedRadar: WorldChunk | null = null;

    for (const chunk of this.chunks.values()) {
      const worldZCenter = -chunk.index * CHUNK_LENGTH;
      const relZ = worldZCenter - playerWorldZ;
      const curveX = roadCurveX(worldZCenter) - playerCurveX;
      chunk.group.position.set(curveX, 0, relZ);
      chunk.group.rotation.y = Math.atan(roadCurveSlope(worldZCenter));

      if (chunk.isTunnel && Math.abs(relZ) < CHUNK_LENGTH * 0.52) {
        isInTunnel = true;
      }

      if (chunk.hasFuelStation) {
        const dz = playerWorldZ - chunk.fuelWorldZ; // positive if station is ahead
        if (Math.abs(dz) < 11) {
          nearbyFuelMeters = Math.round(dz);
        }
      }

      if (chunk.hasRadar) {
        const dz = playerWorldZ - chunk.radarWorldZ;
        if (dz > 0 && dz < 160 && (radarAheadMeters === null || dz < radarAheadMeters)) {
          radarAheadMeters = Math.round(dz);
        }
        if (!chunk.radarTriggered && dz <= 1.5 && dz >= -8) {
          chunk.radarTriggered = true;
          crossedRadar = chunk;
        }
      }
    }

    return {
      isInTunnel,
      district: this.getDistrictAtWorldZ(playerWorldZ),
      nearbyFuelMeters,
      radarAheadMeters,
      crossedRadar,
    };
  }

  getDistrictIdById(id: DistrictId): DistrictSpec {
    return DISTRICT_BY_ID[id];
  }

  dispose(): void {
    this.clear();
    this.roadMatPlain.dispose();
    this.roadMatZebra.dispose();
    this.curbMat.dispose();
    this.sidewalkMat.dispose();
    this.grassMat.dispose();
    this.seaMat.dispose();
    this.roadGeo.dispose();
    this.curbGeo.dispose();
    this.sidewalkGeo.dispose();
    this.groundGeo.dispose();
    this.signPostGeo.dispose();
    this.signPanelGeo.dispose();
    this.districtSignGeo.dispose();
    this.signPostMat.dispose();
  }
}
