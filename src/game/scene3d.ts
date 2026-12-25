import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getSchoolLevel } from './constants';
import {
  createEntranceArchway,
  createExitGate,
  createHallwaySegment,
  createObstacleModel,
  createPickupModel,
  createProjectileModel,
  createStudentModel,
  createTeacherModel,
  type ExitGateRig,
  type StudentRig,
  type TeacherRig,
} from './models3d';
import { createSchoolTextureBundle, type SchoolTextureBundle } from './textures3d';
import type { GameState } from './types';

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

const SEG_LEN = 18;
const SEG_COUNT = 8;

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial;
        if (std.map && std.map.userData?.ownedByObject) {
          std.map.dispose();
        }
        m.dispose();
      }
    }
  });
}

export class SchoolRunner3D {
  readonly isSoftwareGl: boolean;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;

  private envTex: THREE.Texture | null = null;
  private textures: SchoolTextureBundle;
  private currentThemeLevel = -1;
  private anisotropy = 1;

  private hallwayRoot = new THREE.Group();
  private hallwaySegments: THREE.Group[] = [];
  private entranceArch: THREE.Group | null = null;
  private exitGate: ExitGateRig;

  private student: StudentRig;
  private chaser: TeacherRig;
  private boss: TeacherRig;

  private obstacleMeshes = new Map<number, THREE.Group>();
  private pickupMeshes = new Map<number, THREE.Group>();
  private projectileMeshes = new Map<number, THREE.Group>();
  private blastMeshes = new Map<number, THREE.Mesh>();
  private processedBursts = new Set<number>();
  private particles: Particle3D[] = [];
  private particleGeo = new THREE.OctahedronGeometry(0.16);
  private blastGeo = new THREE.SphereGeometry(0.42, 12, 10);
  private blastMat = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    emissive: 0xff2e93,
    emissiveIntensity: 1.4,
    roughness: 0.15,
    metalness: 0.4,
  });

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.PointLight;

  private camX = 0;
  private camY = 4.95;
  private camFov = 64;
  private disposed = false;

  constructor(container: HTMLElement, initialLevel = 1) {
    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'block w-full h-full outline-none';
    this.renderer.domElement.tabIndex = 0;
    this.renderer.domElement.setAttribute('data-testid', 'game-canvas');
    this.renderer.domElement.setAttribute('aria-label', 'SCHOOL CHAOS 3D Runner Arena');

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);
    this.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    const w = Math.max(320, container.clientWidth || window.innerWidth);
    const h = Math.max(320, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(64, w / h, 0.2, 170);
    this.camera.position.set(0, 4.95, 8.6);
    this.camera.lookAt(0, 1.8, -16);
    this.renderer.setSize(w, h, false);

    // Studio RoomEnvironment reflection map (always enabled for crisp PBR metals/neon)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;
    pmrem.dispose();

    // Balanced 3-point warm/cool lighting rig (1 shadow caster max)
    this.hemiLight = new THREE.HemisphereLight(0xa5b4fc, 0x2e1065, 1.05);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 1.45);
    this.keyLight.position.set(6, 14, 10);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 55;
      const d = 16;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.PointLight(0x22d3ee, 2.4, 38, 1.4);
    this.rimLight.position.set(0, 4.4, -10);
    this.scene.add(this.rimLight);

    // Build initial school theme textures & architecture
    const cfg = getSchoolLevel(initialLevel);
    this.textures = createSchoolTextureBundle(
      cfg.palette.floorA,
      cfg.palette.floorB,
      cfg.palette.accentCss,
      this.anisotropy,
    );

    this.scene.add(this.hallwayRoot);

    // Hero actors
    this.student = createStudentModel(this.textures.shadow);
    this.student.root.rotation.y = Math.PI; // Facing down -Z corridor
    this.scene.add(this.student.root);

    this.chaser = createTeacherModel('chaser', this.textures.shadow);
    this.chaser.root.rotation.y = Math.PI;
    this.scene.add(this.chaser.root);

    this.boss = createTeacherModel('principal', this.textures.shadow);
    this.boss.root.rotation.y = 0; // Facing back toward player
    this.boss.root.visible = false;
    this.scene.add(this.boss.root);

    this.exitGate = createExitGate(this.anisotropy);
    this.exitGate.root.visible = false;
    this.scene.add(this.exitGate.root);

    this.applySchoolTheme(initialLevel);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  resize(width: number, height: number): void {
    if (this.disposed) return;
    const w = Math.max(320, width);
    const h = Math.max(320, height);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  focusCanvas(): void {
    this.renderer.domElement.focus();
  }

  private applySchoolTheme(level: number): void {
    if (this.currentThemeLevel === level) return;
    this.currentThemeLevel = level;
    const cfg = getSchoolLevel(level);
    const pal = cfg.palette;

    // Clear old hallway segments & entrance arch
    for (const seg of this.hallwaySegments) {
      this.hallwayRoot.remove(seg);
      disposeObjectTree(seg);
    }
    this.hallwaySegments = [];

    if (this.entranceArch) {
      this.scene.remove(this.entranceArch);
      disposeObjectTree(this.entranceArch);
      this.entranceArch = null;
    }

    // Clear active dynamic obstacle meshes so new school accent applies
    for (const mesh of this.obstacleMeshes.values()) {
      this.scene.remove(mesh);
      disposeObjectTree(mesh);
    }
    this.obstacleMeshes.clear();

    // Regenerate school textures with this school's unique color palette
    const oldTex = this.textures;
    this.textures = createSchoolTextureBundle(pal.floorA, pal.floorB, pal.accentCss, this.anisotropy);
    oldTex.dispose();

    // Update shadows on persistent characters to point at fresh shadow texture
    (this.student.shadow.material as THREE.MeshBasicMaterial).map = this.textures.shadow;
    (this.chaser.shadow.material as THREE.MeshBasicMaterial).map = this.textures.shadow;
    (this.boss.shadow.material as THREE.MeshBasicMaterial).map = this.textures.shadow;

    this.scene.background = new THREE.Color(pal.skyHex);
    this.scene.fog = new THREE.FogExp2(pal.fogHex, 0.0115);
    this.rimLight.color.setHex(pal.neonHex);

    // Build recycled 3D classroom corridor segments stretching ahead
    for (let i = 0; i < SEG_COUNT; i++) {
      const seg = createHallwaySegment(cfg, this.textures, i);
      seg.position.z = 12 - i * SEG_LEN;
      this.hallwayRoot.add(seg);
      this.hallwaySegments.push(seg);
    }

    // Build Grand School Entrance Archway for this level ("Go to School" archway!)
    this.entranceArch = createEntranceArchway(
      cfg.level,
      cfg.name,
      pal.accentCss,
      pal.neonHex,
      this.anisotropy,
    );
    this.scene.add(this.entranceArch);
  }

  private spawnParticles(x: number, y: number, z: number, color: number, count: number): void {
    const cap = Math.min(count, 14);
    for (let i = 0; i < cap; i++) {
      if (this.particles.length > 75) break;
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.9,
        roughness: 0.3,
      });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, -z);
      this.scene.add(mesh);
      const angle = (Math.PI * 2 * i) / cap + Math.random() * 0.5;
      const spd = 2.6 + Math.random() * 4.8;
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 2.5 + Math.random() * 5.2,
        vz: Math.sin(angle) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.65,
      });
    }
  }

  render(state: GameState, dt: number): void {
    if (this.disposed) return;

    this.applySchoolTheme(state.level);
    const cfg = getSchoolLevel(state.level);
    const p = state.player;

    // 1. Scroll 3D classroom hallway segments seamlessly
    const scrollMod = state.worldScrollZ % SEG_LEN;
    for (let i = 0; i < this.hallwaySegments.length; i++) {
      this.hallwaySegments[i].position.z = 14 - i * SEG_LEN + scrollMod;
    }

    // 2. Position Entrance Archway at start of each school (vanishes cleanly once player clears it so it never blocks chase camera)
    if (this.entranceArch) {
      const archSimZ = 18 - state.worldScrollZ;
      this.entranceArch.visible = archSimZ > -0.5 && archSimZ < 110;
      this.entranceArch.position.z = -archSimZ;
    }

    // 3. Animate 3D Student Runner (running limbs, jump tuck, slide crouch, shield & ghost fx)
    this.student.root.position.set(p.x, 0, 0);
    this.student.body.position.y = p.y;
    this.student.body.rotation.z = p.tiltZ;

    const isSliding = p.slideTimer > 0;
    const isAirborne = p.y > 0.12;
    const swing = isAirborne ? 0.65 : isSliding ? 0.2 : Math.sin(p.runCycle) * 0.95;

    this.student.leftLeg.rotation.x = swing;
    this.student.rightLeg.rotation.x = -swing;
    this.student.leftArm.rotation.x = -swing * 0.85;
    this.student.rightArm.rotation.x = swing * 0.85;

    if (isSliding) {
      // Classic Subway Surfers low power slide!
      this.student.body.scale.set(1.08, 0.52, 1.15);
      this.student.body.rotation.x = -0.55;
      this.student.body.position.y = p.y + 0.12;
    } else {
      this.student.body.scale.set(1, 1, 1);
      this.student.body.rotation.x = isAirborne ? 0.14 : 0.08 + Math.abs(Math.sin(p.runCycle)) * 0.04;
      if (!isAirborne) {
        this.student.body.position.y = Math.abs(Math.sin(p.runCycle)) * 0.12;
      }
    }

    // Grounded contact shadow scales down cleanly when jumping!
    const shadowScale = Math.max(0.35, 1 - p.y * 0.22);
    this.student.shadow.scale.setScalar(shadowScale);

    // Shield dome & Ghost / Invulnerability visual cues
    this.student.shieldDome.visible = p.shieldCharges > 0;
    if (p.shieldCharges > 0) {
      this.student.shieldDome.position.y = p.y + (isSliding ? 0.55 : 1.05);
      this.student.shieldDome.rotation.y += dt * 2.4;
    }
    const ghostAlpha = p.invisibleTimer > 0 ? 0.34 : 1.0;
    const isHitInvuln = p.invulnTimer > 0 && p.invisibleTimer <= 0 && (p.stumbleTimer > 0 || state.elapsed > 1.2);
    const blinkHide = isHitInvuln && Math.floor(state.elapsed * 18) % 2 === 0;
    this.student.body.visible = !blinkHide;
    for (const mat of this.student.bodyMaterials) {
      mat.transparent = ghostAlpha < 1;
      mat.opacity = ghostAlpha;
    }

    // 4. Animate Chasing Teacher behind player
    const ch = state.chaser;
    this.chaser.root.visible = ch.active && state.mode !== 'victory';
    this.chaser.root.position.set(ch.x, 0, -ch.z);
    const chSwing = Math.sin(ch.runCycle) * 0.9;
    this.chaser.leftLeg.rotation.x = chSwing;
    this.chaser.rightLeg.rotation.x = -chSwing;
    this.chaser.leftArm.rotation.x = -chSwing;
    this.chaser.rightArm.rotation.x = -0.9 + Math.sin(ch.runCycle * 1.6) * 0.45;
    this.chaser.body.position.y = Math.abs(Math.sin(ch.runCycle)) * 0.14;

    // 5. Animate Principal Boss ahead of player
    const boss = state.boss;
    this.boss.root.visible = boss.active && !boss.defeated;
    if (this.boss.root.visible) {
      this.boss.root.position.set(boss.x, 0, -boss.z);
      this.boss.body.position.y = 0.2 + Math.sin(state.elapsed * 6) * 0.22;
      this.boss.rightArm.rotation.x = -0.8 + Math.sin(state.elapsed * 8) * 0.35;
      const flash = boss.hitFlash > 0;
      for (const m of this.boss.materials) {
        m.emissive.setHex(flash ? 0xffffff : 0x000000);
        m.emissiveIntensity = flash ? 0.7 : 0;
      }
    }

    // 6. Animate Golden Exit Gate when Principal defeated
    if (state.exitGateZ !== null) {
      this.exitGate.root.visible = true;
      this.exitGate.root.position.set(0, 0, -state.exitGateZ);
      const openAngle = state.exitGateOpen * (Math.PI * 0.48);
      this.exitGate.leftDoor.rotation.y = openAngle;
      this.exitGate.rightDoor.rotation.y = -openAngle;
    } else {
      this.exitGate.root.visible = false;
    }

    // 7. Sync Dynamic Obstacles
    const activeObsIds = new Set<number>();
    for (const obs of state.obstacles) {
      activeObsIds.add(obs.id);
      let mesh = this.obstacleMeshes.get(obs.id);
      if (!mesh) {
        mesh = createObstacleModel(obs.kind, this.textures, cfg.palette.neonHex);
        this.scene.add(mesh);
        this.obstacleMeshes.set(obs.id, mesh);
      }
      mesh.position.set(obs.x, 0, -obs.z);
      if (obs.kind === 'giant_eraser') {
        mesh.position.y = Math.sin(obs.phase) * 0.12;
      } else if (obs.kind === 'teacher_patrol') {
        mesh.position.y = Math.abs(Math.sin(obs.phase * 1.4)) * 0.14;
      }
    }
    for (const [id, mesh] of this.obstacleMeshes) {
      if (!activeObsIds.has(id)) {
        this.scene.remove(mesh);
        disposeObjectTree(mesh);
        this.obstacleMeshes.delete(id);
      }
    }

    // 8. Sync Pickups (spinning 3D Samosas, Pizza, Energy Drinks, Power-Ups, Pass Bombs)
    const activePickupIds = new Set<number>();
    for (const pk of state.pickups) {
      activePickupIds.add(pk.id);
      let mesh = this.pickupMeshes.get(pk.id);
      if (!mesh) {
        mesh = createPickupModel(pk.kind);
        this.scene.add(mesh);
        this.pickupMeshes.set(pk.id, mesh);
      }
      mesh.position.set(pk.x, pk.y + Math.sin(pk.phase) * 0.16, -pk.z);
      mesh.rotation.y = pk.phase;
    }
    for (const [id, mesh] of this.pickupMeshes) {
      if (!activePickupIds.has(id)) {
        this.scene.remove(mesh);
        disposeObjectTree(mesh);
        this.pickupMeshes.delete(id);
      }
    }

    // 9. Sync Flying Projectiles
    const activeProjIds = new Set<number>();
    for (const proj of state.projectiles) {
      activeProjIds.add(proj.id);
      let mesh = this.projectileMeshes.get(proj.id);
      if (!mesh) {
        mesh = createProjectileModel(proj.kind, this.textures);
        this.scene.add(mesh);
        this.projectileMeshes.set(proj.id, mesh);
      }
      mesh.position.set(proj.x, proj.y, -proj.z);
      mesh.rotation.y += dt * proj.rotSpeed;
      mesh.rotation.x += dt * proj.rotSpeed * 0.5;
    }
    for (const [id, mesh] of this.projectileMeshes) {
      if (!activeProjIds.has(id)) {
        this.scene.remove(mesh);
        disposeObjectTree(mesh);
        this.projectileMeshes.delete(id);
      }
    }

    // 10. Sync Pass Bomb Blasts
    const activeBlastIds = new Set<number>();
    for (const b of state.blasts) {
      activeBlastIds.add(b.id);
      let mesh = this.blastMeshes.get(b.id);
      if (!mesh) {
        mesh = new THREE.Mesh(this.blastGeo, this.blastMat);
        this.scene.add(mesh);
        this.blastMeshes.set(b.id, mesh);
      }
      mesh.position.set(b.x, b.y, -b.z);
      mesh.scale.setScalar(1 + Math.sin(state.elapsed * 24) * 0.15);
    }
    for (const [id, mesh] of this.blastMeshes) {
      if (!activeBlastIds.has(id)) {
        this.scene.remove(mesh);
        this.blastMeshes.delete(id);
      }
    }

    // 11. Spawn & step 3D burst particles
    for (const b of state.bursts) {
      if (!this.processedBursts.has(b.id)) {
        this.processedBursts.add(b.id);
        this.spawnParticles(b.x, b.y, b.z, b.color, b.count);
      }
    }
    if (this.processedBursts.size > 120) {
      this.processedBursts.clear();
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy -= 16 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y = Math.max(0.08, pt.mesh.position.y + pt.vy * dt);
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.rotation.x += dt * 7;
      pt.mesh.rotation.y += dt * 5;
      pt.mesh.scale.setScalar(Math.max(0.05, pt.life / pt.maxLife));
    }

    // 12. Dynamic Subway Surfers Chase Camera with Smooth Exponential Damping + Speed FOV Kick
    const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
    const targetCamX = p.x * 0.56;
    const targetCamY = 4.75 + p.y * 0.42;
    const targetFov = p.speedBoostTimer > 0 ? 74 : state.boss.active ? 68 : 63;

    this.camX = THREE.MathUtils.damp(this.camX, targetCamX, 8, safeDt);
    this.camY = THREE.MathUtils.damp(this.camY, targetCamY, 7, safeDt);
    this.camFov = THREE.MathUtils.damp(this.camFov, targetFov, 5, safeDt);
    if (Math.abs(this.camera.fov - this.camFov) > 0.05) {
      this.camera.fov = this.camFov;
      this.camera.updateProjectionMatrix();
    }

    let shakeX = 0;
    let shakeY = 0;
    if (state.shakeTimer > 0) {
      shakeX = (Math.random() - 0.5) * state.shakeIntensity * 1.4;
      shakeY = (Math.random() - 0.5) * state.shakeIntensity * 1.1;
    }

    const portraitBoostZ = this.camera.aspect < 0.85 ? 2.4 : 0;
    this.camera.position.set(this.camX + shakeX, this.camY + shakeY, 8.4 + portraitBoostZ);
    this.camera.lookAt(this.camX * 0.45, 1.85 + p.y * 0.25, -18);

    this.renderer.render(this.scene, this.camera);
  }

  afterDraw(cb: () => void): number {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      return window.setTimeout(cb, 80);
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        window.setTimeout(cb, 65);
      }
    };
    return window.setTimeout(poll, 6);
  }

  dispose(): void {
    this.disposed = true;
    for (const seg of this.hallwaySegments) disposeObjectTree(seg);
    if (this.entranceArch) disposeObjectTree(this.entranceArch);
    disposeObjectTree(this.exitGate.root);
    disposeObjectTree(this.student.root);
    disposeObjectTree(this.chaser.root);
    disposeObjectTree(this.boss.root);
    for (const m of this.obstacleMeshes.values()) disposeObjectTree(m);
    for (const m of this.pickupMeshes.values()) disposeObjectTree(m);
    for (const m of this.projectileMeshes.values()) disposeObjectTree(m);
    for (const pt of this.particles) (pt.mesh.material as THREE.Material).dispose();
    this.particleGeo.dispose();
    this.blastGeo.dispose();
    this.blastMat.dispose();
    this.textures.dispose();
    if (this.envTex) this.envTex.dispose();
    this.renderer.dispose();
  }
}
