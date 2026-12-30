import * as THREE from 'three';
import type { CameraMode, QualityLevel } from '../types/game';
import type { CockpitRig } from './MeshFactory';
import type { VehicleState } from './VehiclePhysics';

export class CameraAndMirrors {
  public readonly mainCamera: THREE.PerspectiveCamera;
  private rearCam: THREE.PerspectiveCamera;
  private leftCam: THREE.PerspectiveCamera;
  private rightCam: THREE.PerspectiveCamera;

  private rearRT: THREE.WebGLRenderTarget;
  private leftRT: THREE.WebGLRenderTarget;
  private rightRT: THREE.WebGLRenderTarget;

  private fallbackMat: THREE.MeshBasicMaterial;
  private rearMat: THREE.MeshBasicMaterial;
  private leftMat: THREE.MeshBasicMaterial;
  private rightMat: THREE.MeshBasicMaterial;

  private frameCounter = 0;
  private shakeAmp = 0;
  private menuOrbitAngle = 0.55;

  constructor(aspect: number) {
    this.mainCamera = new THREE.PerspectiveCamera(74, aspect, 0.1, 380);

    // Wide rear-view mirror looking back through cabin (+Z)
    this.rearCam = new THREE.PerspectiveCamera(46, 2.8, 0.15, 130);
    // Side mirrors looking backward along flanks
    this.leftCam = new THREE.PerspectiveCamera(48, 1.5, 0.2, 95);
    this.rightCam = new THREE.PerspectiveCamera(48, 1.5, 0.2, 95);

    this.rearRT = new THREE.WebGLRenderTarget(384, 144, { depthBuffer: true });
    this.leftRT = new THREE.WebGLRenderTarget(256, 172, { depthBuffer: true });
    this.rightRT = new THREE.WebGLRenderTarget(256, 172, { depthBuffer: true });

    // Flip X horizontally for natural mirror reflection + sharp anisotropy
    for (const rt of [this.rearRT, this.leftRT, this.rightRT]) {
      rt.texture.wrapS = THREE.RepeatWrapping;
      rt.texture.repeat.x = -1;
      rt.texture.offset.x = 1;
      rt.texture.anisotropy = 4;
      rt.texture.colorSpace = THREE.SRGBColorSpace;
    }

    this.rearMat = new THREE.MeshBasicMaterial({ map: this.rearRT.texture });
    this.leftMat = new THREE.MeshBasicMaterial({ map: this.leftRT.texture });
    this.rightMat = new THREE.MeshBasicMaterial({ map: this.rightRT.texture });
    this.fallbackMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
  }

  resize(width: number, height: number): void {
    this.mainCamera.aspect = width / Math.max(1, height);
    this.mainCamera.updateProjectionMatrix();
  }

  addShake(amount: number): void {
    this.shakeAmp = Math.min(0.28, this.shakeAmp + amount);
  }

  attachMirrors(cockpit: CockpitRig, quality: QualityLevel): void {
    const enabled = quality !== 'low';
    cockpit.rearMirrorPlane.material = enabled ? this.rearMat : this.fallbackMat;
    cockpit.leftMirrorPlane.material = enabled ? this.leftMat : this.fallbackMat;
    cockpit.rightMirrorPlane.material = enabled ? this.rightMat : this.fallbackMat;
  }

  updateMainCamera(
    dt: number,
    mode: 'playing' | 'menu' | 'garage',
    cameraMode: CameraMode,
    vehicle: VehicleState,
    lookYaw: number,
    lookPitch: number,
    cockpit: CockpitRig,
    exteriorRoot: THREE.Group,
    boardingCam?: { phase: 'pickup' | 'dropoff'; progress: number } | null,
  ): void {
    this.shakeAmp = Math.max(0, this.shakeAmp - dt * 1.4);
    const sx = (Math.random() - 0.5) * this.shakeAmp;
    const sy = (Math.random() - 0.5) * this.shakeAmp * 0.7;

    if (mode === 'menu' || mode === 'garage') {
      this.mainCamera.rotation.order = 'XYZ';
      this.menuOrbitAngle += dt * (mode === 'garage' ? 0.36 : 0.16);
      // Orbit around front-3/4 angle so grille, roof beacon & checkered sides shine
      const angle = mode === 'garage' ? this.menuOrbitAngle : 0.56 + Math.sin(this.menuOrbitAngle) * 0.35;
      const radius = mode === 'garage' ? 7.6 : 7.8;
      const height = mode === 'garage' ? 2.4 : 2.6;
      const ox = Math.sin(angle) * radius;
      const oz = -Math.cos(angle) * radius;
      const camPos = new THREE.Vector3(
        exteriorRoot.position.x + ox,
        height,
        exteriorRoot.position.z + oz,
      );
      // Compute camera-right horizontal vector: normalize(cross(forward, up))
      const forward = new THREE.Vector3(-ox, 0, -oz).normalize();
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
      // Look slightly to the RIGHT of the taxi so the taxi renders cleanly on the LEFT side of the screen
      const target = new THREE.Vector3(exteriorRoot.position.x, 0.85, exteriorRoot.position.z).addScaledVector(
        right,
        2.15,
      );
      this.mainCamera.position.copy(camPos);
      this.mainCamera.lookAt(target);
      this.mainCamera.fov = 45;
      this.mainCamera.updateProjectionMatrix();
      return;
    }

    if (cameraMode === 'cockpit') {
      const boardingEase = boardingCam ? Math.sin(boardingCam.progress * Math.PI) : 0;
      const totalYaw = lookYaw + boardingEase * 0.45 + vehicle.steeringAngle * 0.04;
      const totalPitch = lookPitch - vehicle.pitch * 0.35;

      cockpit.root.position.set(vehicle.lateralX, 0, 0);
      cockpit.root.rotation.set(vehicle.pitch * 0.4, vehicle.yawOffset * 0.28, vehicle.roll * 0.55);

      // Subtle natural neck/head shift when looking around inside the 360° cabin
      const eyeX = vehicle.lateralX - 0.14 + Math.sin(totalYaw) * 0.09 + sx;
      const eyeY = 1.56 + sy + Math.sin(vehicle.wheelSpin * 0.2) * (vehicle.speedKmh > 10 ? 0.006 : 0.001);
      const eyeZ = 0.16 + (1 - Math.cos(totalYaw)) * 0.05;

      this.mainCamera.fov = 78 + Math.min(6, vehicle.speedKmh * 0.045);
      this.mainCamera.position.set(eyeX, eyeY, eyeZ);
      this.mainCamera.rotation.order = 'YXZ';
      this.mainCamera.rotation.set(totalPitch, -totalYaw, -vehicle.roll * 0.25);
      this.mainCamera.updateProjectionMatrix();
    } else {
      // Wide exterior 3rd-person landscape chase camera (+ cinematic side swing on pickup/dropoff)
      this.mainCamera.rotation.order = 'XYZ';
      const ease = boardingCam ? Math.sin(boardingCam.progress * Math.PI) : 0;
      this.mainCamera.fov = 68 + Math.min(10, vehicle.speedKmh * 0.06);
      const targetCamX = vehicle.lateralX * 0.85 + sx + ease * 2.1;
      const targetCamY = 3.65 + sy - ease * 0.65;
      const targetCamZ = 7.65 - ease * 1.9;
      this.mainCamera.position.set(targetCamX, targetCamY, targetCamZ);
      this.mainCamera.lookAt(
        vehicle.lateralX * (1 - ease) * 0.92 + vehicle.lateralX * ease + ease * 1.15,
        1.25 - ease * 0.2,
        -18 * (1 - ease) + 0.3 * ease,
      );
      this.mainCamera.updateProjectionMatrix();
    }
  }

  renderMirrors(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    cockpit: CockpitRig,
    vehicle: VehicleState,
    quality: QualityLevel,
  ): void {
    if (quality === 'low' || !cockpit.root.visible) return;
    this.frameCounter += 1;

    const updateRear = this.frameCounter % 2 === 0;
    const updateLeft = this.frameCounter % 4 === 1;
    const updateRight = this.frameCounter % 4 === 3;
    if (!updateRear && !updateLeft && !updateRight) return;

    const prevTarget = renderer.getRenderTarget();
    cockpit.rearMirrorPlane.visible = false;
    cockpit.leftMirrorPlane.visible = false;
    cockpit.rightMirrorPlane.visible = false;

    if (updateRear) {
      // Looking back through cabin (+Z) so seated passenger & trailing cars appear live
      this.rearCam.position.set(vehicle.lateralX, 1.56, 0.25);
      this.rearCam.lookAt(vehicle.lateralX, 1.24, 18);
      renderer.setRenderTarget(this.rearRT);
      renderer.render(scene, this.rearCam);
    }

    if (updateLeft) {
      this.leftCam.position.set(vehicle.lateralX - 1.18, 1.2, -0.45);
      this.leftCam.lookAt(vehicle.lateralX - 2.1, 1.05, 18);
      renderer.setRenderTarget(this.leftRT);
      renderer.render(scene, this.leftCam);
    }

    if (updateRight) {
      this.rightCam.position.set(vehicle.lateralX + 1.18, 1.2, -0.45);
      this.rightCam.lookAt(vehicle.lateralX + 2.1, 1.05, 18);
      renderer.setRenderTarget(this.rightRT);
      renderer.render(scene, this.rightCam);
    }

    cockpit.rearMirrorPlane.visible = true;
    cockpit.leftMirrorPlane.visible = true;
    cockpit.rightMirrorPlane.visible = true;
    renderer.setRenderTarget(prevTarget);
  }

  dispose(): void {
    this.rearRT.dispose();
    this.leftRT.dispose();
    this.rightRT.dispose();
    this.rearMat.dispose();
    this.leftMat.dispose();
    this.rightMat.dispose();
    this.fallbackMat.dispose();
  }
}
