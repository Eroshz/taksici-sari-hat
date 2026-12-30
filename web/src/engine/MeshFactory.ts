import * as THREE from 'three';
import { TAXI_BY_ID } from '../data/catalog';
import type { OrnamentType, PassengerPalette, TaxiModelId } from '../types/game';
import type { TextureFactory } from './TextureFactory';

export interface TaxiExteriorRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  rearRightDoorPivot: THREE.Group;
  wheels: THREE.Mesh[];
  roofSignMat: THREE.MeshStandardMaterial;
  tailLightMat: THREE.MeshStandardMaterial;
  headLightMat: THREE.MeshStandardMaterial;
  lightBeams: THREE.Group;
  plateMat: THREE.MeshBasicMaterial;
  roofStatus: 'BOŞ' | 'DOLU';
}

export interface CockpitRig {
  root: THREE.Group;
  steeringPivot: THREE.Group;
  rightHandGroup: THREE.Group;
  rightArmMesh: THREE.Mesh;
  gearLeverPivot: THREE.Group;
  gearKnobMat: THREE.MeshStandardMaterial;
  ornamentPivot: THREE.Group;
  speedNeedlePivot: THREE.Group;
  rpmNeedlePivot: THREE.Group;
  rearMirrorPlane: THREE.Mesh;
  leftMirrorPlane: THREE.Mesh;
  rightMirrorPlane: THREE.Mesh;
  rearPassengerSlot: THREE.Group;
  dashTrimMat: THREE.MeshStandardMaterial;
  headLightBeams: THREE.Group;
}

export interface VoxelCharacterRig {
  root: THREE.Group;
  rightArmPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  headGroup: THREE.Group;
}

export interface TrafficRig {
  root: THREE.Group;
  kind: 'sedan' | 'van' | 'truck' | 'bus' | 'police';
  halfWidth: number;
  halfLength: number;
  wheels: THREE.Mesh[];
  tailMat: THREE.MeshBasicMaterial;
  headMat: THREE.MeshBasicMaterial;
  sirenRed?: THREE.MeshBasicMaterial;
  sirenBlue?: THREE.MeshBasicMaterial;
}

export class MeshFactory {
  private boxGeo = new THREE.BoxGeometry(1, 1, 1);
  private wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12);
  private shadowGeo = new THREE.PlaneGeometry(1, 1);
  private sharedShadowMat = new THREE.MeshBasicMaterial({
    color: 0x09090b,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  private matCache = new Map<string, THREE.MeshStandardMaterial>();
  private facadeMatCache = new Map<string, THREE.MeshStandardMaterial>();
  private shopSignMatCache = new Map<string, THREE.MeshBasicMaterial>();
  private roadSignMatCache = new Map<string, THREE.MeshBasicMaterial>();
  private lampBulbMatDay = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  private lampBulbMatNight = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  private lampGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });

  constructor(private textures: TextureFactory) {
    this.wheelGeo.rotateZ(Math.PI / 2);
    this.shadowGeo.rotateX(-Math.PI / 2);
  }

  public getCachedRoadSignMat(
    line1: string,
    line2: string,
    bg = '#0284C7',
    doubleSide = false,
  ): THREE.MeshBasicMaterial {
    const key = `${line1}|${line2}|${bg}|${doubleSide ? 1 : 0}`;
    const existing = this.roadSignMatCache.get(key);
    if (existing) return existing;
    const mat = new THREE.MeshBasicMaterial({
      map: this.textures.getRoadSignTexture(line1, line2, bg),
      side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    });
    this.roadSignMatCache.set(key, mat);
    return mat;
  }

  private getCachedShopSignMat(label: string, bg: string, fg = '#FFFFFF'): THREE.MeshBasicMaterial {
    const key = `${label}|${bg}|${fg}`;
    const existing = this.shopSignMatCache.get(key);
    if (existing) return existing;
    const mat = new THREE.MeshBasicMaterial({
      map: this.textures.getShopSignTexture(label, bg, fg),
    });
    this.shopSignMatCache.set(key, mat);
    return mat;
  }

  private box(
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
  ): THREE.Mesh {
    const m = new THREE.Mesh(this.boxGeo, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    return m;
  }

  private flatMat(color: THREE.ColorRepresentation, emissive = 0x000000, emissiveIntensity = 0): THREE.MeshStandardMaterial {
    const key = `${String(color)}|${emissive}|${emissiveIntensity}`;
    const existing = this.matCache.get(key);
    if (existing) return existing;
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.85,
      metalness: 0.05,
      emissive,
      emissiveIntensity,
      flatShading: true,
    });
    this.matCache.set(key, mat);
    return mat;
  }

  createDropShadow(w: number, d: number, y = 0.03): THREE.Mesh {
    const m = new THREE.Mesh(this.shadowGeo, this.sharedShadowMat);
    m.scale.set(w, 1, d);
    m.position.y = y;
    return m;
  }

  createTaxiExterior(modelId: TaxiModelId, plateText: string): TaxiExteriorRig {
    const spec = TAXI_BY_ID[modelId];
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const bodyMat = this.flatMat(spec.bodyColor);
    const darkMat = this.flatMat('#1E293B');
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#0EA5E9',
      roughness: 0.25,
      metalness: 0.35,
      opacity: 0.82,
      transparent: true,
    });
    const checkerMat = new THREE.MeshStandardMaterial({
      map: this.textures.getTaxiCheckerTexture(),
      roughness: 0.7,
    });

    const isRetro = modelId === 'klasik';
    const isTurkuaz = modelId === 'turkuaz';
    const cabinH = isRetro ? 0.68 : isTurkuaz ? 0.66 : 0.6;
    const bodyLen = isTurkuaz ? 4.45 : 4.25;
    const bodyW = 1.88;

    // Ground shadow
    root.add(this.createDropShadow(bodyW + 0.45, bodyLen + 0.45, 0.04));

    // Lower chassis
    bodyGroup.add(this.box(bodyW, 0.56, bodyLen, bodyMat, 0, 0.62, 0));
    // Bumpers
    bodyGroup.add(this.box(bodyW + 0.06, 0.2, 0.22, darkMat, 0, 0.42, bodyLen / 2 - 0.04));
    bodyGroup.add(this.box(bodyW + 0.06, 0.2, 0.22, darkMat, 0, 0.42, -bodyLen / 2 + 0.04));

    // Checkered taxi beltline stripe on both sides (shortened on right rear so swinging door has zero z-fighting)
    bodyGroup.add(this.box(0.03, 0.16, bodyLen * 0.42, checkerMat, bodyW / 2 + 0.012, 0.68, -0.78));
    bodyGroup.add(this.box(0.03, 0.16, bodyLen * 0.72, checkerMat, -bodyW / 2 - 0.012, 0.68, 0));

    // Optional racing stripe for turbo model
    if (spec.hasStripe) {
      const stripeMat = this.flatMat('#111827');
      bodyGroup.add(this.box(0.32, 0.03, bodyLen + 0.01, stripeMat, 0, 0.91, 0));
      bodyGroup.add(this.box(0.32, 0.03, 1.82, stripeMat, 0, 0.9 + cabinH + 0.02, 0.14));
    }

    // Cabin / greenhouse
    const cabLen = isRetro ? 2.1 : 2.18;
    const cabZ = 0.15;
    bodyGroup.add(this.box(bodyW - 0.22, cabinH, cabLen, bodyMat, 0, 0.9 + cabinH / 2, cabZ));
    // Dark cabin interior backing inside right-rear doorway cavity
    bodyGroup.add(this.box(0.16, 0.88, 0.94, darkMat, bodyW / 2 - 0.12, 0.85, 0.56));
    // Windshield & rear window
    bodyGroup.add(this.box(bodyW - 0.36, cabinH - 0.16, 0.06, glassMat, 0, 0.92 + cabinH / 2, cabZ - cabLen / 2 - 0.01));
    bodyGroup.add(this.box(bodyW - 0.36, cabinH - 0.16, 0.06, glassMat, 0, 0.92 + cabinH / 2, cabZ + cabLen / 2 + 0.01));
    // Side windows (right side front fixed window; rear-right glass moves with hinged door)
    bodyGroup.add(this.box(0.05, cabinH - 0.18, cabLen * 0.44, glassMat, (bodyW - 0.2) / 2 + 0.01, 0.92 + cabinH / 2, -0.4));
    bodyGroup.add(this.box(0.05, cabinH - 0.18, cabLen - 0.28, glassMat, -(bodyW - 0.2) / 2 - 0.01, 0.92 + cabinH / 2, cabZ));

    // Hinged Rear-Right Door (pivots outward toward sidewalk on pickup/dropoff)
    const chromeMat = this.flatMat('#CBD5E1');
    const rearRightDoorPivot = new THREE.Group();
    rearRightDoorPivot.position.set(bodyW / 2 + 0.005, 0.62, 0.08);
    // Lower painted door panel
    rearRightDoorPivot.add(this.box(0.08, 0.5, 0.92, bodyMat, 0, 0.02, 0.46));
    // Checkered stripe segment on the door
    rearRightDoorPivot.add(this.box(0.095, 0.15, 0.9, checkerMat, 0.004, 0.06, 0.46));
    // Chrome handle
    rearRightDoorPivot.add(this.box(0.05, 0.055, 0.16, chromeMat, 0.045, 0.17, 0.72));
    // Upper door window frame + glass
    const upperFrameH = cabinH - 0.16;
    rearRightDoorPivot.add(this.box(0.06, upperFrameH, 0.86, bodyMat, -0.05, 0.29 + upperFrameH / 2, 0.46));
    rearRightDoorPivot.add(this.box(0.072, upperFrameH - 0.1, 0.74, glassMat, -0.048, 0.29 + upperFrameH / 2, 0.46));
    bodyGroup.add(rearRightDoorPivot);

    // Side mirrors
    bodyGroup.add(this.box(0.22, 0.14, 0.12, darkMat, bodyW / 2 + 0.08, 0.98, -0.58));
    bodyGroup.add(this.box(0.22, 0.14, 0.12, darkMat, -bodyW / 2 - 0.08, 0.98, -0.58));

    // Optional Turbo spoiler
    if (spec.hasSpoiler) {
      const spMat = this.flatMat('#0F172A');
      bodyGroup.add(this.box(0.12, 0.28, 0.12, spMat, -0.62, 1.04, bodyLen / 2 - 0.28));
      bodyGroup.add(this.box(0.12, 0.28, 0.12, spMat, 0.62, 1.04, bodyLen / 2 - 0.28));
      bodyGroup.add(this.box(bodyW - 0.08, 0.09, 0.32, spMat, 0, 1.2, bodyLen / 2 - 0.3));
    }

    // Roof TAKSİ beacon
    const roofSignMat = new THREE.MeshStandardMaterial({
      map: this.textures.getRoofSignTexture('BOŞ'),
      emissive: 0x22c55e,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    bodyGroup.add(this.box(0.76, 0.24, 0.28, roofSignMat, 0, 0.9 + cabinH + 0.13, -0.15));

    // Headlights & Taillights
    const headLightMat = new THREE.MeshStandardMaterial({
      color: '#FEF9C3',
      emissive: 0xfef08a,
      emissiveIntensity: 0.3,
    });
    bodyGroup.add(this.box(0.38, 0.18, 0.08, headLightMat, -0.62, 0.66, -bodyLen / 2));
    bodyGroup.add(this.box(0.38, 0.18, 0.08, headLightMat, 0.62, 0.66, -bodyLen / 2));
    // Grille
    bodyGroup.add(this.box(0.72, 0.2, 0.07, darkMat, 0, 0.6, -bodyLen / 2));

    const tailLightMat = new THREE.MeshStandardMaterial({
      color: '#DC2626',
      emissive: 0xef4444,
      emissiveIntensity: 0.45,
    });
    bodyGroup.add(this.box(0.42, 0.18, 0.08, tailLightMat, -0.6, 0.68, bodyLen / 2));
    bodyGroup.add(this.box(0.42, 0.18, 0.08, tailLightMat, 0.6, 0.68, bodyLen / 2));

    // License plates
    const plateMat = new THREE.MeshBasicMaterial({
      map: this.textures.getPlateTexture(plateText),
    });
    bodyGroup.add(this.box(0.68, 0.17, 0.05, plateMat, 0, 0.49, bodyLen / 2 + 0.05));
    bodyGroup.add(this.box(0.68, 0.17, 0.05, plateMat, 0, 0.46, -bodyLen / 2 - 0.05));

    // Headlight cone beams (visible at night or flash)
    const lightBeams = new THREE.Group();
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beamGeo = new THREE.PlaneGeometry(2.6, 15);
    beamGeo.rotateX(-Math.PI / 2);
    const beamL = new THREE.Mesh(beamGeo, beamMat);
    beamL.position.set(-0.7, 0.12, -bodyLen / 2 - 7.5);
    const beamR = new THREE.Mesh(beamGeo, beamMat);
    beamR.position.set(0.7, 0.12, -bodyLen / 2 - 7.5);
    lightBeams.add(beamL, beamR);
    lightBeams.visible = false;
    root.add(lightBeams);

    // Wheels
    const wheelMat = this.flatMat('#0F172A');
    const hubMat = this.flatMat('#CBD5E1');
    const wheelPositions: [number, number][] = [
      [-bodyW / 2 - 0.02, -1.28],
      [bodyW / 2 + 0.02, -1.28],
      [-bodyW / 2 - 0.02, 1.28],
      [bodyW / 2 + 0.02, 1.28],
    ];
    const wheels: THREE.Mesh[] = [];
    for (const [wx, wz] of wheelPositions) {
      const wMesh = new THREE.Mesh(this.wheelGeo, wheelMat);
      wMesh.position.set(wx, 0.36, wz);
      const hub = this.box(0.28, 0.24, 0.24, hubMat, 0, 0, 0);
      wMesh.add(hub);
      root.add(wMesh);
      wheels.push(wMesh);
    }

    return {
      root,
      bodyGroup,
      rearRightDoorPivot,
      wheels,
      roofSignMat,
      tailLightMat,
      headLightMat,
      lightBeams,
      plateMat,
      roofStatus: 'BOŞ',
    };
  }

  createCockpitRig(modelId: TaxiModelId, ornament: OrnamentType): CockpitRig {
    const spec = TAXI_BY_ID[modelId];
    const root = new THREE.Group();

    const bodyPaint = this.flatMat(spec.bodyColor);
    const dashTrimMat = this.flatMat('#1E293B');
    const darkPlastic = this.flatMat('#0F172A');
    const clothMat = new THREE.MeshStandardMaterial({
      map: this.textures.getDashClothTexture(),
      roughness: 0.95,
    });
    const chromeMat = this.flatMat('#94A3B8');

    // Visible front hood outside windshield (lowered slightly for generous road view)
    root.add(this.box(2.05, 0.14, 1.25, bodyPaint, 0, 0.84, -1.66));
    if (spec.hasStripe) {
      root.add(this.box(0.28, 0.02, 1.25, darkPlastic, 0, 0.92, -1.66));
    }

    // Main wide dashboard shelf (slim & low for generous panoramic view)
    root.add(this.box(3.1, 0.24, 0.54, dashTrimMat, 0, 0.86, -0.84));
    // Patterned retro Turkish dash cloth across right side
    root.add(this.box(1.16, 0.02, 0.34, clothMat, 0.58, 0.99, -0.84));
    // Sleek cowl over instrument cluster
    root.add(this.box(0.58, 0.11, 0.26, darkPlastic, -0.26, 1.05, -0.82));

    // Ultra-slim, wide-set A-pillars & raised top windshield visor bar (wide panoramic landscape!)
    root.add(this.box(0.045, 1.16, 0.07, bodyPaint, -1.54, 1.54, -0.78));
    root.add(this.box(0.045, 1.16, 0.07, bodyPaint, 1.54, 1.54, -0.78));
    root.add(this.box(3.16, 0.06, 0.16, darkPlastic, 0, 2.08, -0.76));
    // Slim sunstrip along very top edge
    const sunstripMat = this.flatMat(spec.isVip ? '#0891B2' : '#CA8A04');
    root.add(this.box(3.04, 0.03, 0.02, sunstripMat, 0, 2.03, -0.79));

    // Analog speedometer & RPM dials inside cluster (cleanly visible above larger steering wheel)
    const speedDialMat = new THREE.MeshBasicMaterial({ map: this.textures.getGaugeDialTexture('KM/H', '180') });
    const rpmDialMat = new THREE.MeshBasicMaterial({ map: this.textures.getGaugeDialTexture('RPM', 'x1000') });
    const dialGeo = new THREE.CircleGeometry(0.072, 20);
    const speedDial = new THREE.Mesh(dialGeo, speedDialMat);
    speedDial.position.set(-0.37, 1.09, -0.68);
    const rpmDial = new THREE.Mesh(dialGeo, rpmDialMat);
    rpmDial.position.set(-0.17, 1.09, -0.68);
    root.add(speedDial, rpmDial);

    const needleMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const speedNeedlePivot = new THREE.Group();
    speedNeedlePivot.position.set(-0.37, 1.09, -0.67);
    speedNeedlePivot.add(this.box(0.01, 0.052, 0.008, needleMat, 0, 0.022, 0));
    speedNeedlePivot.add(this.box(0.022, 0.022, 0.012, darkPlastic, 0, 0, 0.003));

    const rpmNeedlePivot = new THREE.Group();
    rpmNeedlePivot.position.set(-0.17, 1.09, -0.67);
    rpmNeedlePivot.add(this.box(0.01, 0.052, 0.008, needleMat, 0, 0.022, 0));
    rpmNeedlePivot.add(this.box(0.022, 0.022, 0.012, darkPlastic, 0, 0, 0.003));
    root.add(speedNeedlePivot, rpmNeedlePivot);

    // 3D Live Taksimetre unit mounted prominently center-dash (clear of right pedals!)
    const taksiScreenMat = new THREE.MeshBasicMaterial({ map: this.textures.taksimetreTexture });
    const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.14), taksiScreenMat);
    const taksiMount = new THREE.Group();
    taksiMount.position.set(0.32, 1.13, -0.70);
    taksiMount.rotation.y = -0.14;
    taksiMount.rotation.x = -0.06;
    taksiMount.add(this.box(0.39, 0.165, 0.08, darkPlastic));
    taksiMount.add(screenPlane);
    screenPlane.position.set(0, 0, 0.042);
    root.add(taksiMount);

    // 3D Automatic Gear Shifter Console (clearly visible between wheel and Taksimetre!)
    const shifterConsole = new THREE.Group();
    shifterConsole.position.set(0.05, 0.93, -0.45);
    shifterConsole.rotation.x = -0.22;
    shifterConsole.add(this.box(0.18, 0.11, 0.24, darkPlastic, 0, -0.04, 0));
    // Chrome bezel & PRND strip
    shifterConsole.add(this.box(0.14, 0.02, 0.19, chromeMat, 0, 0.02, 0));
    shifterConsole.add(this.box(0.06, 0.024, 0.15, this.flatMat('#09090B'), 0, 0.024, 0));
    // Small glowing PRND dots on left side of gate
    shifterConsole.add(this.box(0.016, 0.026, 0.016, this.flatMat('#EF4444', 0xef4444, 0.8), -0.048, 0.026, -0.05));
    shifterConsole.add(this.box(0.016, 0.026, 0.016, this.flatMat('#FACC15', 0xfacc15, 0.6), -0.048, 0.026, -0.01));
    shifterConsole.add(this.box(0.016, 0.026, 0.016, this.flatMat('#22C55E', 0x22c55e, 0.9), -0.048, 0.026, 0.03));

    const gearLeverPivot = new THREE.Group();
    gearLeverPivot.position.set(0, 0.02, 0);
    // Chrome stalk
    gearLeverPivot.add(this.box(0.024, 0.16, 0.024, chromeMat, 0, 0.08, 0));
    // Sporty automatic shift knob with emissive pulse material
    const gearKnobMat = new THREE.MeshStandardMaterial({
      color: '#1E293B',
      emissive: 0xfacc15,
      emissiveIntensity: 0.12,
      roughness: 0.4,
      metalness: 0.2,
    });
    gearLeverPivot.add(this.box(0.064, 0.064, 0.072, gearKnobMat, 0, 0.175, 0));
    // Yellow stripe & button cap on knob
    gearLeverPivot.add(this.box(0.066, 0.018, 0.032, this.flatMat('#FACC15', 0xfacc15, 0.4), 0, 0.205, 0));
    gearLeverPivot.add(this.box(0.022, 0.028, 0.026, chromeMat, -0.034, 0.175, -0.018));
    shifterConsole.add(gearLeverPivot);
    root.add(shifterConsole);

    // Enlarged 3D Steering wheel + blocky blue-sleeved driver left hand/arm
    const steeringPivot = new THREE.Group();
    steeringPivot.position.set(-0.28, 1.01, -0.44);
    steeringPivot.rotation.x = -0.28;
    const wheelRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.028, 8, 24),
      darkPlastic,
    );
    steeringPivot.add(wheelRim);
    // Yellow top-center alignment strip
    steeringPivot.add(this.box(0.048, 0.054, 0.056, this.flatMat('#FACC15'), 0, 0.22, 0));
    // Spokes + center horn pad
    steeringPivot.add(this.box(0.42, 0.05, 0.03, chromeMat, 0, -0.02, 0));
    steeringPivot.add(this.box(0.055, 0.21, 0.03, chromeMat, 0, -0.105, 0));
    steeringPivot.add(this.box(0.13, 0.098, 0.044, darkPlastic, 0, -0.01, 0.012));

    // Driver left hand/arm stays anchored to steering wheel at 9 o'clock
    const sleeveMat = this.flatMat('#1D4ED8');
    const skinMat = this.flatMat('#FDBA74');
    steeringPivot.add(this.box(0.072, 0.076, 0.072, skinMat, -0.215, 0.02, 0.02));
    const armL = this.box(0.078, 0.078, 0.3, sleeveMat, -0.24, -0.05, 0.18);
    armL.rotation.x = 0.42;
    armL.rotation.y = 0.16;
    steeringPivot.add(armL);
    root.add(steeringPivot);

    // Driver right hand/arm is articulated separately so it reaches over to shift the 3D automatic lever!
    const rightHandGroup = new THREE.Group();
    rightHandGroup.position.set(-0.065, 1.03, -0.42);
    rightHandGroup.add(this.box(0.072, 0.076, 0.072, skinMat, 0, 0, 0));
    root.add(rightHandGroup);

    const rightArmMesh = this.box(0.078, 0.078, 0.32, sleeveMat, -0.02, 0.93, -0.24);
    root.add(rightArmMesh);

    // Real-time Rear-View Mirror frame (raised high near top edge so road stays unobstructed)
    root.add(this.box(0.42, 0.125, 0.035, darkPlastic, 0.02, 1.90, -0.72));
    root.add(this.box(0.024, 0.11, 0.024, darkPlastic, 0.02, 1.99, -0.73));
    const rearMirrorMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
    const rearMirrorPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.10), rearMirrorMat);
    rearMirrorPlane.position.set(0.02, 1.90, -0.698);
    root.add(rearMirrorPlane);

    // Hanging mirror ornament pendulum (raised & compact so it never blocks horizon)
    const ornamentPivot = new THREE.Group();
    ornamentPivot.position.set(0.02, 1.83, -0.70);
    if (ornament !== 'none') {
      const stringMesh = this.box(0.008, 0.065, 0.008, this.flatMat('#CBD5E1'), 0, -0.032, 0);
      ornamentPivot.add(stringMesh);
      if (ornament === 'nazar') {
        ornamentPivot.add(this.box(0.076, 0.076, 0.02, this.flatMat('#1D4ED8'), 0, -0.10, 0));
        ornamentPivot.add(this.box(0.048, 0.048, 0.024, this.flatMat('#FFFFFF'), 0, -0.10, 0));
        ornamentPivot.add(this.box(0.028, 0.028, 0.028, this.flatMat('#06B6D4'), 0, -0.10, 0));
        ornamentPivot.add(this.box(0.014, 0.014, 0.032, this.flatMat('#0F172A'), 0, -0.10, 0));
      } else if (ornament === 'tesbih') {
        const beadMat = this.flatMat('#D97706');
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ornamentPivot.add(
            this.box(0.018, 0.018, 0.018, beadMat, Math.cos(a) * 0.032, -0.10 + Math.sin(a) * 0.035, 0),
          );
        }
        ornamentPivot.add(this.box(0.014, 0.042, 0.014, this.flatMat('#FACC15'), 0, -0.16, 0));
      } else if (ornament === 'dice') {
        ornamentPivot.add(this.box(0.052, 0.052, 0.052, this.flatMat('#F8FAFC'), -0.022, -0.10, 0));
        ornamentPivot.add(this.box(0.052, 0.052, 0.052, this.flatMat('#EF4444'), 0.032, -0.13, 0.01));
      }
    }
    root.add(ornamentPivot);

    // Real-time Left & Right Side Mirrors (pushed outward and raised cleanly above enlarged HUD wheel)
    const mirrorHousingL = new THREE.Group();
    mirrorHousingL.position.set(-1.50, 1.54, -0.76);
    mirrorHousingL.rotation.y = 0.2;
    mirrorHousingL.add(this.box(0.25, 0.155, 0.042, darkPlastic));
    const leftMirrorPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.128),
      new THREE.MeshBasicMaterial({ color: 0x334155 }),
    );
    leftMirrorPlane.position.set(0, 0, 0.024);
    mirrorHousingL.add(leftMirrorPlane);
    root.add(mirrorHousingL);

    const mirrorHousingR = new THREE.Group();
    mirrorHousingR.position.set(1.40, 1.54, -0.76);
    mirrorHousingR.rotation.y = -0.2;
    mirrorHousingR.add(this.box(0.25, 0.155, 0.042, darkPlastic));
    const rightMirrorPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.128),
      new THREE.MeshBasicMaterial({ color: 0x334155 }),
    );
    rightMirrorPlane.position.set(0, 0, 0.024);
    mirrorHousingR.add(rightMirrorPlane);
    root.add(mirrorHousingR);

    // Complete 360° Cozy Voxel Taxi Interior (keeps panoramic windshield & rear-view mirror unobstructed!)
    const doorTrimMat = this.flatMat('#1E293B');
    const armrestMat = this.flatMat('#334155');
    const seatMat = this.flatMat('#475569');
    const seatAccentMat = this.flatMat('#334155');
    const headlinerMat = this.flatMat('#273449');

    // Cabin floor & center console tunnel with handbrake lever
    root.add(this.box(3.16, 0.08, 2.52, darkPlastic, 0, 0.44, 0.42));
    root.add(this.box(0.24, 0.28, 1.38, darkPlastic, 0.05, 0.66, 0.25));
    // Handbrake lever extending slightly up from center tunnel
    const handbrake = this.box(0.05, 0.06, 0.34, this.flatMat('#0F172A'), 0.05, 0.80, 0.18);
    handbrake.rotation.x = 0.42;
    root.add(handbrake);
    root.add(this.box(0.04, 0.04, 0.05, chromeMat, 0.05, 0.86, 0.04));

    // Left & right front door panels + armrests + chrome handles
    for (const side of [-1, 1] as const) {
      root.add(this.box(0.10, 0.62, 1.32, doorTrimMat, side * 1.54, 0.76, -0.18));
      root.add(this.box(0.14, 0.08, 0.72, armrestMat, side * 1.48, 0.96, -0.14));
      root.add(this.box(0.12, 0.05, 0.16, chromeMat, side * 1.47, 1.01, -0.44));
      // Window sill trim strip
      root.add(this.box(0.12, 0.04, 1.32, darkPlastic, side * 1.54, 1.08, -0.18));
      // Rear door panel + armrest
      root.add(this.box(0.10, 0.62, 1.05, doorTrimMat, side * 1.54, 0.76, 1.06));
      root.add(this.box(0.14, 0.08, 0.60, armrestMat, side * 1.48, 0.96, 1.06));
      root.add(this.box(0.12, 0.04, 1.05, darkPlastic, side * 1.54, 1.08, 1.06));
      // Slim B-pillar & C-pillar framing wide side windows
      root.add(this.box(0.065, 1.16, 0.11, bodyPaint, side * 1.54, 1.54, 0.52));
      root.add(this.box(0.08, 1.16, 0.18, bodyPaint, side * 1.54, 1.54, 1.62));
      // Side upper roof rails
      root.add(this.box(0.08, 0.06, 2.42, darkPlastic, side * 1.54, 2.08, 0.44));
    }

    // Rear upper roof header + full ceiling headliner + subtle warm interior dome light
    root.add(this.box(3.16, 0.08, 0.16, darkPlastic, 0, 2.08, 1.62));
    root.add(this.box(3.12, 0.06, 2.42, headlinerMat, 0, 2.12, 0.44));
    root.add(this.box(0.26, 0.03, 0.14, this.flatMat('#FEF9C3', 0xfef08a, 0.75), 0, 2.07, 0.25));

    // Front right passenger seat (cushion, backrest & headrest below side window line)
    root.add(this.box(0.58, 0.16, 0.56, seatMat, 0.66, 0.68, 0.16));
    root.add(this.box(0.58, 0.66, 0.14, seatMat, 0.66, 1.05, 0.42));
    root.add(this.box(0.46, 0.46, 0.03, seatAccentMat, 0.66, 1.05, 0.34));
    root.add(this.box(0.30, 0.20, 0.12, seatAccentMat, 0.66, 1.48, 0.43));

    // Upgraded rear bench seat + parcel shelf (clear below rear window & mirror sightline)
    root.add(this.box(2.74, 0.22, 0.58, seatMat, 0, 0.72, 1.32));
    root.add(this.box(2.74, 0.58, 0.18, seatMat, 0, 1.10, 1.56));
    root.add(this.box(2.68, 0.10, 0.36, darkPlastic, 0, 1.38, 1.72));
    // Rear-seat passenger anchor (sits cleanly on rear bench, visible in Rear-View Mirror & shoulder glance!)
    const rearPassengerSlot = new THREE.Group();
    rearPassengerSlot.position.set(0.36, 0.80, 1.30);
    root.add(rearPassengerSlot);

    // Cockpit night headlight beams ahead of hood
    const headLightBeams = new THREE.Group();
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const bGeo = new THREE.PlaneGeometry(4.2, 22);
    bGeo.rotateX(-Math.PI / 2);
    const beam = new THREE.Mesh(bGeo, beamMat);
    beam.position.set(0, 0.14, -12.5);
    headLightBeams.add(beam);
    headLightBeams.visible = false;
    root.add(headLightBeams);

    return {
      root,
      steeringPivot,
      rightHandGroup,
      rightArmMesh,
      gearLeverPivot,
      gearKnobMat,
      ornamentPivot,
      speedNeedlePivot,
      rpmNeedlePivot,
      rearMirrorPlane,
      leftMirrorPlane,
      rightMirrorPlane,
      rearPassengerSlot,
      dashTrimMat,
      headLightBeams,
    };
  }

  createVoxelCharacter(palette: PassengerPalette, seated = false): VoxelCharacterRig {
    const root = new THREE.Group();
    const shirtMat = this.flatMat(palette.shirt);
    const pantsMat = this.flatMat(palette.pants);
    const skinMat = this.flatMat(palette.skin);
    const hairMat = this.flatMat(palette.hair);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.11, 0.62, 0);
    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.11, 0.62, 0);

    if (!seated) {
      root.add(this.createDropShadow(0.65, 0.55, 0.03));
      // Articulated legs pivoted at hips (y=0.62) for smooth walking stride
      leftLegPivot.add(this.box(0.18, 0.62, 0.18, pantsMat, 0, -0.31, 0));
      rightLegPivot.add(this.box(0.18, 0.62, 0.18, pantsMat, 0, -0.31, 0));
      root.add(leftLegPivot, rightLegPivot);
    }

    const baseY = seated ? 0 : 0.62;
    // Torso
    root.add(this.box(0.46, 0.56, 0.26, shirtMat, 0, baseY + 0.28, 0));

    // Grouped head, hair, hat, and eyes
    const headGroup = new THREE.Group();
    headGroup.position.set(0, baseY + 0.74, 0);
    headGroup.add(this.box(0.36, 0.36, 0.36, skinMat, 0, 0, 0));
    headGroup.add(this.box(0.39, 0.12, 0.39, hairMat, 0, 0.16, 0));
    if (palette.hat) {
      headGroup.add(this.box(0.44, 0.14, 0.44, this.flatMat(palette.hat), 0, 0.22, 0));
    }
    // 2-pixel voxel eyes on -Z (front facing camera in backseat or street)
    headGroup.add(this.box(0.06, 0.06, 0.02, eyeMat, -0.08, 0.01, -0.185));
    headGroup.add(this.box(0.06, 0.06, 0.02, eyeMat, 0.08, 0.01, -0.185));
    root.add(headGroup);

    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.31, baseY + 0.5, 0);
    leftArmPivot.add(this.box(0.14, 0.46, 0.14, shirtMat, 0, -0.2, 0));
    root.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.31, baseY + 0.5, 0);
    rightArmPivot.add(this.box(0.14, 0.46, 0.14, shirtMat, 0, -0.2, 0));
    root.add(rightArmPivot);

    return { root, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, headGroup };
  }

  createTrafficVehicle(kind: TrafficRig['kind'], color: string): TrafficRig {
    const root = new THREE.Group();
    const bodyMat = this.flatMat(color);
    const darkMat = this.flatMat('#1E293B');
    const glassMat = this.flatMat('#38BDF8');
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const wheels: THREE.Mesh[] = [];

    let w = 1.84;
    let l = 4.1;
    let lowerH = 0.56;
    let cabH = 0.58;
    let cabLen = 2.0;

    if (kind === 'van') {
      w = 2.02;
      l = 4.8;
      lowerH = 0.92;
      cabH = 0.78;
      cabLen = 4.5;
    } else if (kind === 'truck') {
      w = 2.25;
      l = 6.2;
      lowerH = 0.78;
      cabH = 1.5;
      cabLen = 1.8;
    } else if (kind === 'bus') {
      w = 2.4;
      l = 8.4;
      lowerH = 1.3;
      cabH = 1.25;
      cabLen = 8.1;
    }

    root.add(this.createDropShadow(w + 0.4, l + 0.4, 0.04));
    root.add(this.box(w, lowerH, l, bodyMat, 0, 0.34 + lowerH / 2, 0));

    if (kind === 'truck') {
      // Cab front
      root.add(this.box(w - 0.14, 1.05, 1.7, bodyMat, 0, 0.9 + 0.52, -l / 2 + 0.92));
      root.add(this.box(w - 0.32, 0.55, 0.06, glassMat, 0, 1.5, -l / 2 + 0.05));
      // Cargo box
      root.add(this.box(w + 0.04, 1.85, 4.15, this.flatMat('#F8FAFC'), 0, 1.98, 0.92));
    } else {
      root.add(this.box(w - 0.16, cabH, cabLen, kind === 'bus' ? this.flatMat('#F8FAFC') : bodyMat, 0, 0.34 + lowerH + cabH / 2, kind === 'sedan' ? 0.14 : 0));
      root.add(this.box(w - 0.28, cabH * 0.68, cabLen + 0.04, glassMat, 0, 0.34 + lowerH + cabH * 0.52, kind === 'sedan' ? 0.14 : 0));
    }

    // Taillights (+Z rear) & headlights (-Z front)
    root.add(this.box(0.36, 0.18, 0.06, tailMat, -w * 0.32, 0.72, l / 2 + 0.02));
    root.add(this.box(0.36, 0.18, 0.06, tailMat, w * 0.32, 0.72, l / 2 + 0.02));
    root.add(this.box(0.36, 0.18, 0.06, headMat, -w * 0.32, 0.72, -l / 2 - 0.02));
    root.add(this.box(0.36, 0.18, 0.06, headMat, w * 0.32, 0.72, -l / 2 - 0.02));

    let sirenRed: THREE.MeshBasicMaterial | undefined;
    let sirenBlue: THREE.MeshBasicMaterial | undefined;
    if (kind === 'police') {
      sirenRed = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      sirenBlue = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
      root.add(this.box(0.45, 0.14, 0.2, sirenRed, -0.24, 1.56, 0));
      root.add(this.box(0.45, 0.14, 0.2, sirenBlue, 0.24, 1.56, 0));
    }

    const zOff = l * 0.32;
    for (const [wx, wz] of [
      [-w / 2, -zOff],
      [w / 2, -zOff],
      [-w / 2, zOff],
      [w / 2, zOff],
    ] as [number, number][]) {
      const wm = new THREE.Mesh(this.wheelGeo, darkMat);
      wm.position.set(wx, 0.36, wz);
      root.add(wm);
      wheels.push(wm);
    }

    return {
      root,
      kind,
      halfWidth: w / 2,
      halfLength: l / 2,
      wheels,
      tailMat,
      headMat,
      sirenRed,
      sirenBlue,
    };
  }

  createBuilding(
    w: number,
    h: number,
    d: number,
    wallColor: string,
    night: boolean,
    shopInfo?: { label: string; bg: string; awningColor?: string },
  ): THREE.Group {
    const g = new THREE.Group();
    const cols = Math.max(2, Math.round(w / 2.2));
    const rows = Math.max(3, Math.round(h / 2.8));
    const facadeKey = `${wallColor}|${night ? 1 : 0}|${cols}|${rows}`;
    let facadeMat = this.facadeMatCache.get(facadeKey);
    if (!facadeMat) {
      const facadeTex = this.textures.getBuildingFacadeTexture(wallColor, night, cols, rows);
      facadeMat = new THREE.MeshStandardMaterial({
        map: facadeTex,
        roughness: 0.85,
        emissive: night ? new THREE.Color('#FEF08A') : new THREE.Color(0x000000),
        emissiveMap: night ? facadeTex : null,
        emissiveIntensity: night ? 0.52 : 0,
      });
      this.facadeMatCache.set(facadeKey, facadeMat);
    }
    g.add(this.box(w, h, d, facadeMat, 0, h / 2, 0));
    // Roof lip
    g.add(this.box(w + 0.3, 0.35, d + 0.3, this.flatMat('#334155'), 0, h + 0.15, 0));

    if (shopInfo) {
      const signMat = this.getCachedShopSignMat(shopInfo.label, shopInfo.bg);
      // Facing the road (+X or -X handled by parent rotation)
      g.add(this.box(0.18, 1.0, Math.min(w, d) * 0.72, signMat, w / 2 + 0.12, 2.75, 0));
      const awningMat = this.flatMat(shopInfo.awningColor ?? shopInfo.bg);
      const awning = this.box(1.15, 0.16, Math.min(w, d) * 0.82, awningMat, w / 2 + 0.52, 2.15, 0);
      awning.rotation.z = -0.24;
      g.add(awning);
    }

    return g;
  }

  createTree(pink = false): THREE.Group {
    const g = new THREE.Group();
    g.add(this.createDropShadow(2.1, 2.1, 0.04));
    g.add(this.box(0.45, 2.2, 0.45, this.flatMat('#78350F'), 0, 1.1, 0));
    const leafMat = this.flatMat(pink ? '#F472B6' : '#22C55E');
    const leafTop = this.flatMat(pink ? '#F9A8D4' : '#4ADE80');
    g.add(this.box(2.1, 1.35, 2.1, leafMat, 0, 2.65, 0));
    g.add(this.box(1.35, 0.95, 1.35, leafTop, 0, 3.65, 0));
    return g;
  }

  createStreetLamp(side: -1 | 1, night: boolean): THREE.Group {
    const g = new THREE.Group();
    const poleMat = this.flatMat('#1E293B');
    g.add(this.box(0.18, 6.2, 0.18, poleMat, 0, 3.1, 0));
    g.add(this.box(1.8, 0.14, 0.14, poleMat, -side * 0.85, 6.1, 0));
    const bulbMat = night ? this.lampBulbMatNight : this.lampBulbMatDay;
    g.add(this.box(0.55, 0.18, 0.3, bulbMat, -side * 1.55, 5.95, 0));
    if (night) {
      const glow = new THREE.Mesh(this.shadowGeo, this.lampGlowMat);
      glow.scale.set(5.5, 1, 5.5);
      glow.position.set(-side * 1.6, 0.06, 0);
      g.add(glow);
    }
    return g;
  }

  createVendorCart(): THREE.Group {
    const g = new THREE.Group();
    g.add(this.createDropShadow(1.6, 2.2, 0.04));
    g.add(this.box(1.1, 0.9, 1.6, this.flatMat('#DC2626'), 0, 0.72, 0));
    g.add(this.box(1.0, 0.5, 1.45, this.flatMat('#FEF08A'), 0, 1.38, 0));
    g.add(this.box(1.5, 0.16, 2.1, this.flatMat('#F8FAFC'), 0, 2.25, 0));
    g.add(this.box(1.52, 0.12, 0.5, this.flatMat('#DC2626'), 0, 2.26, -0.55));
    g.add(this.box(1.52, 0.12, 0.5, this.flatMat('#DC2626'), 0, 2.26, 0.55));
    g.add(this.box(0.08, 0.95, 0.08, this.flatMat('#334155'), -0.5, 1.75, -0.7));
    g.add(this.box(0.08, 0.95, 0.08, this.flatMat('#334155'), 0.5, 1.75, 0.7));
    return g;
  }

  createFuelStation(): THREE.Group {
    const g = new THREE.Group();
    // Canopy over right shoulder bay
    const blueMat = this.flatMat('#0284C7');
    const orangeMat = this.flatMat('#F97316');
    const whiteMat = this.flatMat('#F8FAFC');
    g.add(this.box(4.8, 0.55, 14, blueMat, 8.2, 5.2, 0));
    g.add(this.box(4.95, 0.22, 14.1, orangeMat, 8.2, 5.55, 0));
    g.add(this.box(0.45, 5.2, 0.45, whiteMat, 6.2, 2.6, -5.8));
    g.add(this.box(0.45, 5.2, 0.45, whiteMat, 6.2, 2.6, 5.8));
    g.add(this.box(0.45, 5.2, 0.45, whiteMat, 10.1, 2.6, -5.8));
    g.add(this.box(0.45, 5.2, 0.45, whiteMat, 10.1, 2.6, 5.8));

    // Pumps
    for (const pz of [-2.4, 2.4]) {
      g.add(this.box(0.7, 1.8, 0.9, orangeMat, 9.2, 0.9, pz));
      g.add(this.box(0.74, 0.45, 0.65, whiteMat, 9.2, 1.45, pz));
    }

    // Glowing roadside sign
    const signMat = this.getCachedShopSignMat('AKARYAKIT', '#0284C7', '#FEF08A');
    g.add(this.box(0.24, 1.3, 4.4, signMat, 5.9, 5.25, 0));

    // Fuel zone highlight strip on right lane edge
    const zoneMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    const zone = new THREE.Mesh(this.shadowGeo, zoneMat);
    zone.scale.set(3.2, 1, 13.5);
    zone.position.set(4.1, 0.06, 0);
    g.add(zone);
    return g;
  }

  createRadarGate(speedLimit: number): THREE.Group {
    const g = new THREE.Group();
    const metal = this.flatMat('#475569');
    g.add(this.box(0.45, 6.5, 0.45, metal, -6.8, 3.25, 0));
    g.add(this.box(0.45, 6.5, 0.45, metal, 6.8, 3.25, 0));
    g.add(this.box(14.1, 0.5, 0.45, metal, 0, 6.2, 0));

    const signMat = this.getCachedRoadSignMat(`RADAR ${speedLimit}`, 'HIZ KONTROL', '#DC2626', false);
    g.add(this.box(4.4, 1.5, 0.25, signMat, 0, 6.3, 0.32));

    // Camera pods
    g.add(this.box(0.35, 0.32, 0.5, this.flatMat('#0F172A'), -3.6, 5.8, 0.25));
    g.add(this.box(0.35, 0.32, 0.5, this.flatMat('#0F172A'), 0, 5.8, 0.25));
    g.add(this.box(0.35, 0.32, 0.5, this.flatMat('#0F172A'), 3.6, 5.8, 0.25));
    return g;
  }

  createTunnelSegment(length: number): THREE.Group {
    const g = new THREE.Group();
    const wallMat = this.flatMat('#475569');
    const roofMat = this.flatMat('#334155');
    const stripeMat = this.flatMat('#FACC15');

    g.add(this.box(0.8, 6.4, length, wallMat, -6.8, 3.2, 0));
    g.add(this.box(0.8, 6.4, length, wallMat, 6.8, 3.2, 0));
    g.add(this.box(14.4, 0.7, length, roofMat, 0, 6.5, 0));
    g.add(this.box(0.18, 0.35, length, stripeMat, -6.36, 1.4, 0));
    g.add(this.box(0.18, 0.35, length, stripeMat, 6.36, 1.4, 0));

    for (let z = -length / 2 + 6; z < length / 2; z += 12) {
      g.add(this.box(2.6, 0.14, 0.5, this.lampBulbMatNight, 0, 6.08, z));
    }
    return g;
  }

  createBollard(): THREE.Group {
    const g = new THREE.Group();
    g.add(this.box(0.2, 0.75, 0.2, this.flatMat('#FACC15'), 0, 0.375, 0));
    g.add(this.box(0.22, 0.16, 0.22, this.flatMat('#0F172A'), 0, 0.58, 0));
    return g;
  }

  createPickupBeacon(mode: 'street' | 'radio' | 'dropoff' | boolean = 'street'): THREE.Group {
    const resolved: 'street' | 'radio' | 'dropoff' =
      typeof mode === 'boolean' ? (mode ? 'dropoff' : 'street') : mode;
    const g = new THREE.Group();
    const color = resolved === 'dropoff' ? 0x22c55e : resolved === 'radio' ? 0x06b6d4 : 0xfacc15;
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: resolved === 'radio' ? 0.52 : 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.85, 24), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    const pillarHeight = resolved === 'dropoff' ? 7.0 : resolved === 'radio' ? 5.8 : 4.2;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.78, pillarHeight, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: resolved === 'street' ? 0.18 : 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    pillar.position.y = pillarHeight / 2;
    g.add(pillar);

    if (resolved === 'dropoff') {
      const signMat = this.getCachedShopSignMat('HEDEF', '#16A34A', '#FFFFFF');
      g.add(this.box(2.4, 0.65, 0.12, signMat, 0, 4.2, 0));
    } else if (resolved === 'radio') {
      const signMat = this.getCachedShopSignMat('ÇAĞRI', '#0284C7', '#FEF08A');
      g.add(this.box(2.4, 0.65, 0.12, signMat, 0, 4.0, 0));
    }
    return g;
  }

  dispose(): void {
    this.boxGeo.dispose();
    this.wheelGeo.dispose();
    this.shadowGeo.dispose();
    this.sharedShadowMat.dispose();
    this.lampBulbMatDay.dispose();
    this.lampBulbMatNight.dispose();
    this.lampGlowMat.dispose();
    for (const mat of this.matCache.values()) {
      mat.dispose();
    }
    this.matCache.clear();
    for (const mat of this.facadeMatCache.values()) {
      mat.dispose();
    }
    this.facadeMatCache.clear();
    for (const mat of this.shopSignMatCache.values()) {
      mat.dispose();
    }
    this.shopSignMatCache.clear();
    for (const mat of this.roadSignMatCache.values()) {
      mat.dispose();
    }
    this.roadSignMatCache.clear();
  }
}
