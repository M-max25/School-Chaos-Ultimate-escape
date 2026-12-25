import * as THREE from 'three';
import type { ObstacleKind, PickupKind, ProjectileKind, SchoolLevelConfig } from './types';
import { createBannerTexture, type SchoolTextureBundle } from './textures3d';

export interface StudentRig {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shieldDome: THREE.Mesh;
  shadow: THREE.Mesh;
  bodyMaterials: THREE.MeshStandardMaterial[];
}

export interface TeacherRig {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shadow: THREE.Mesh;
  materials: THREE.MeshStandardMaterial[];
}

export interface ExitGateRig {
  root: THREE.Group;
  leftDoor: THREE.Group;
  rightDoor: THREE.Group;
}

function makeMat(
  color: number,
  roughness = 0.55,
  metalness = 0.08,
  emissive = 0x000000,
  emissiveIntensity = 0,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

function addShadowMesh(parent: THREE.Object3D, shadowTex: THREE.CanvasTexture, radius = 0.85): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  parent.add(mesh);
  return mesh;
}

export function createStudentModel(shadowTex: THREE.CanvasTexture): StudentRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = makeMat(0xffc99e, 0.65, 0.02);
  const hairMat = makeMat(0x281349, 0.85, 0.05);
  const shirtMat = makeMat(0x06b6d4, 0.52, 0.06);
  const stripeMat = makeMat(0xfacc15, 0.45, 0.12);
  const pantsMat = makeMat(0x1e293b, 0.75, 0.04);
  const shoeMat = makeMat(0xff2e93, 0.38, 0.15);
  const packMat = makeMat(0x7c3aed, 0.58, 0.08);
  const glassMat = makeMat(0xffffff, 0.15, 0.2);
  const rimMat = makeMat(0x0f172a, 0.25, 0.75);

  const bodyMaterials = [skinMat, hairMat, shirtMat, stripeMat, pantsMat, shoeMat, packMat];

  // Torso + yellow varsity stripe
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.4), shirtMat);
  torso.position.y = 1.02;
  torso.castShadow = true;
  body.add(torso);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.42), stripeMat);
  stripe.position.y = 0.96;
  body.add(stripe);

  // 3D School Backpack (primary back-facing silhouette for Subway Surfers camera!)
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.28), packMat);
  backpack.position.set(0, 1.04, -0.32);
  backpack.castShadow = true;
  body.add(backpack);

  const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.1), stripeMat);
  packPocket.position.set(0, 0.9, -0.47);
  body.add(packPocket);

  // Head + spiky hair tufts + cartoon glasses
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), skinMat);
  head.position.y = 1.66;
  head.castShadow = true;
  body.add(head);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.set(0, 1.7, -0.02);
  body.add(hairCap);

  // 3 spiky cartoon hair cones on top
  for (let i = -1; i <= 1; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 6), hairMat);
    spike.position.set(i * 0.15, 2.02 - Math.abs(i) * 0.04, 0.03);
    spike.rotation.z = -i * 0.35;
    body.add(spike);
  }

  // Glasses on front face (+Z)
  for (const sx of [-0.12, 0.12]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 8, 16), rimMat);
    rim.position.set(sx, 1.66, 0.29);
    body.add(rim);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12), glassMat);
    lens.position.set(sx, 1.66, 0.285);
    body.add(lens);
  }

  // Arms
  const makeArm = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.44, 1.32, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.36, 4, 8), shirtMat);
    upper.position.y = -0.22;
    upper.castShadow = true;
    g.add(upper);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), skinMat);
    hand.position.y = -0.46;
    g.add(hand);
    body.add(g);
    return g;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs + Neon Sneakers
  const makeLeg = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.18, 0.66, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 4, 8), pantsMat);
    leg.position.y = -0.26;
    leg.castShadow = true;
    g.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.42), shoeMat);
    shoe.position.set(0, -0.56, 0.08);
    shoe.castShadow = true;
    g.add(shoe);
    body.add(g);
    return g;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Homework Shield Dome
  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.32, 20, 16),
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.28,
      roughness: 0.1,
      metalness: 0.2,
      depthWrite: false,
    }),
  );
  shieldDome.position.y = 1.05;
  shieldDome.visible = false;
  root.add(shieldDome);

  const shadow = addShadowMesh(root, shadowTex, 0.85);

  return {
    root,
    body,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    shieldDome,
    shadow,
    bodyMaterials,
  };
}

export function createTeacherModel(
  variant: 'chaser' | 'patrol' | 'principal',
  shadowTex: THREE.CanvasTexture,
): TeacherRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const isPrincipal = variant === 'principal';
  const scale = isPrincipal ? 1.42 : 1.08;
  body.scale.setScalar(scale);

  const suitColor = isPrincipal ? 0x2e1065 : variant === 'patrol' ? 0x1d4ed8 : 0x991b1b;
  const tieColor = isPrincipal ? 0xff2e93 : 0xfacc15;
  const suitMat = makeMat(suitColor, 0.55, 0.1);
  const tieMat = makeMat(tieColor, 0.35, 0.15, isPrincipal ? 0xff2e93 : 0x000000, isPrincipal ? 0.35 : 0);
  const skinMat = makeMat(0xf5b995, 0.65, 0.02);
  const darkMat = makeMat(0x0f172a, 0.4, 0.35);
  const goldMat = makeMat(0xfacc15, 0.22, 0.82, 0xfacc15, 0.2);

  const materials = [suitMat, tieMat, skinMat, darkMat, goldMat];

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.88, 0.48), suitMat);
  torso.position.y = 1.08;
  torso.castShadow = true;
  body.add(torso);

  const tie = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 4), tieMat);
  tie.rotation.x = Math.PI;
  tie.position.set(0, 1.12, 0.26);
  body.add(tie);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), skinMat);
  head.position.y = 1.78;
  head.castShadow = true;
  body.add(head);

  // Angry eyebrows + glasses
  for (const sx of [-0.13, 0.13]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.06), darkMat);
    brow.position.set(sx, 1.9, 0.3);
    brow.rotation.z = -sx * 2.2;
    body.add(brow);
  }

  if (isPrincipal) {
    // Golden Principal Crown / Cap with neon crest!
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.22, 8), darkMat);
    crown.position.y = 2.08;
    body.add(crown);
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), goldMat);
    badge.position.set(0, 2.15, 0.28);
    body.add(badge);
  } else {
    const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.08), darkMat);
    glasses.position.set(0, 1.8, 0.31);
    body.add(glasses);
  }

  const makeArm = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.54, 1.4, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 8), suitMat);
    arm.position.y = -0.24;
    g.add(arm);
    if (side === 1) {
      // Wooden Ruler or Megaphone!
      if (isPrincipal) {
        const mega = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.52, 10), goldMat);
        mega.rotation.x = Math.PI / 2;
        mega.position.set(0, -0.45, 0.32);
        g.add(mega);
      } else {
        const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.04), goldMat);
        ruler.position.set(0, -0.22, 0.24);
        ruler.rotation.x = 0.6;
        g.add(ruler);
      }
    }
    body.add(g);
    return g;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const makeLeg = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.22, 0.65, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.38, 4, 8), darkMat);
    leg.position.y = -0.26;
    g.add(leg);
    body.add(g);
    return g;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  const shadow = addShadowMesh(root, shadowTex, isPrincipal ? 1.25 : 0.92);

  return { root, body, leftArm, rightArm, leftLeg, rightLeg, shadow, materials };
}

export function createObstacleModel(
  kind: ObstacleKind,
  textures: SchoolTextureBundle,
  accentHex: number,
): THREE.Group {
  const g = new THREE.Group();

  switch (kind) {
    case 'desk': {
      const woodMat = makeMat(0xc07a3c, 0.52, 0.06);
      const legMat = makeMat(0x475569, 0.28, 0.78);
      const bookMat = makeMat(0x38bdf8, 0.5, 0.08);
      // Desktop
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 1.15), woodMat);
      top.position.y = 0.92;
      top.castShadow = true;
      g.add(top);
      // 4 metal legs
      for (const lx of [-0.82, 0.82]) {
        for (const lz of [-0.46, 0.46]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 8), legMat);
          leg.position.set(lx, 0.45, lz);
          g.add(leg);
        }
      }
      // Open textbook & pencil
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.42), bookMat);
      book.position.set(-0.25, 1.03, 0.05);
      book.rotation.y = 0.2;
      g.add(book);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.55), woodMat);
      seat.position.set(0.1, 0.52, -0.62);
      g.add(seat);
      break;
    }

    case 'acid_spill': {
      const acidMat = makeMat(0x84cc16, 0.15, 0.1, 0x65a30d, 0.9);
      const puddle = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.08, 16), acidMat);
      puddle.position.y = 0.05;
      g.add(puddle);
      for (let i = 0; i < 5; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.14 + (i % 3) * 0.06, 10, 8), acidMat);
        b.position.set(Math.cos(i * 1.4) * 0.58, 0.18 + (i % 2) * 0.14, Math.sin(i * 1.4) * 0.52);
        g.add(b);
      }
      // Knocked-over beaker
      const beaker = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.28, 0.62, 12),
        makeMat(0xa5f3fc, 0.1, 0.25, 0x22d3ee, 0.25),
      );
      beaker.rotation.z = Math.PI / 2.2;
      beaker.position.set(-0.62, 0.25, -0.2);
      g.add(beaker);
      break;
    }

    case 'wet_cone': {
      const yellowMat = makeMat(0xfacc15, 0.35, 0.1, 0xfacc15, 0.18);
      const darkMat = makeMat(0x1e293b, 0.65, 0.15);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.28, 0.2), yellowMat);
      bar.position.y = 0.78;
      bar.castShadow = true;
      g.add(bar);
      for (const sx of [-0.65, 0.65]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 10), yellowMat);
        cone.position.set(sx, 0.45, 0);
        cone.castShadow = true;
        g.add(cone);
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.62), darkMat);
        base.position.set(sx, 0.04, 0);
        g.add(base);
      }
      break;
    }

    case 'hurdle': {
      const pipeMat = makeMat(0xe2e8f0, 0.25, 0.8);
      const stripeMat = makeMat(0xf43f5e, 0.38, 0.1, 0xf43f5e, 0.22);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 0.14), stripeMat);
      topBar.position.y = 0.96;
      topBar.castShadow = true;
      g.add(topBar);
      for (const sx of [-0.92, 0.92]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.0, 8), pipeMat);
        post.position.set(sx, 0.5, 0);
        g.add(post);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.8), pipeMat);
        foot.position.set(sx, 0.04, 0);
        g.add(foot);
      }
      break;
    }

    case 'overhead_board': {
      const postMat = makeMat(0x64748b, 0.3, 0.78);
      const boardMat = new THREE.MeshStandardMaterial({
        map: textures.slideSign,
        roughness: 0.42,
        metalness: 0.1,
      });
      const neonMat = makeMat(0xfacc15, 0.25, 0.2, 0xfacc15, 0.85);
      for (const sx of [-1.18, 1.18]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.75, 0.18), postMat);
        post.position.set(sx, 1.375, 0);
        g.add(post);
      }
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.15, 0.22), boardMat);
      board.position.y = 1.98;
      board.castShadow = true;
      g.add(board);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.1, 0.26), neonMat);
      trim.position.y = 1.38;
      g.add(trim);
      break;
    }

    case 'lab_pipes': {
      const pipeMat = makeMat(0x94a3b8, 0.22, 0.88);
      const glowMat = makeMat(0x22d3ee, 0.2, 0.2, 0x22d3ee, 0.9);
      for (const sx of [-1.2, 1.2]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.9, 10), pipeMat);
        pillar.position.set(sx, 1.45, 0);
        g.add(pillar);
      }
      for (const py of [1.55, 2.15]) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.5, 12), pipeMat);
        tube.rotation.z = Math.PI / 2;
        tube.position.y = py;
        tube.castShadow = true;
        g.add(tube);
      }
      const ring = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.5), glowMat);
      ring.position.y = 1.34;
      g.add(ring);
      break;
    }

    case 'giant_eraser': {
      // Classic hovering 3D Giant Pink & Blue Eraser (slide underneath!)
      const pinkMat = makeMat(0xff4d94, 0.55, 0.05, 0xff2e93, 0.2);
      const blueMat = makeMat(0x38bdf8, 0.55, 0.05, 0x0ea5e9, 0.2);
      const pink = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.72, 1.05), pinkMat);
      pink.position.set(-0.42, 1.75, 0);
      pink.castShadow = true;
      g.add(pink);
      const blue = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.72, 1.05), blueMat);
      blue.position.set(0.64, 1.75, 0);
      blue.castShadow = true;
      g.add(blue);
      addShadowMesh(g, textures.shadow, 1.05);
      break;
    }

    case 'locker_tower': {
      const bodyMat = makeMat(0x4c1d95, 0.38, 0.45);
      const trimMat = makeMat(accentHex, 0.25, 0.3, accentHex, 0.75);
      const handleMat = makeMat(0xe2e8f0, 0.2, 0.9);
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.85, 1.3), bodyMat);
      cabinet.position.y = 1.425;
      cabinet.castShadow = true;
      g.add(cabinet);
      for (const sx of [-0.62, 0, 0.62]) {
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.55, 0.08), makeMat(0x6d28d9, 0.32, 0.5));
        door.position.set(sx, 1.42, 0.65);
        g.add(door);
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.08), handleMat);
        handle.position.set(sx + 0.18, 1.48, 0.7);
        g.add(handle);
      }
      const topStrip = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.12, 1.36), trimMat);
      topStrip.position.y = 2.88;
      g.add(topStrip);
      break;
    }

    case 'lunch_cart': {
      const steelMat = makeMat(0xcbd5e1, 0.22, 0.85);
      const pizzaBoxMat = makeMat(0xfb923c, 0.65, 0.05);
      const wheelMat = makeMat(0x0f172a, 0.8, 0.1);
      const neonMat = makeMat(0xff2e93, 0.25, 0.2, 0xff2e93, 0.8);
      // 3-tier rolling cart
      for (const sy of [0.42, 1.25, 2.02]) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 2.2), steelMat);
        shelf.position.y = sy;
        shelf.castShadow = true;
        g.add(shelf);
      }
      for (const sx of [-0.88, 0.88]) {
        for (const sz of [-1.0, 1.0]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), steelMat);
          post.position.set(sx, 1.1, sz);
          g.add(post);
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 10), wheelMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(sx, 0.18, sz);
          g.add(wheel);
        }
      }
      // Stacked cafeteria trays + glowing front bumper
      const stack = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 1.15), pizzaBoxMat);
      stack.position.set(0, 2.28, 0);
      g.add(stack);
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.14, 0.12), neonMat);
      bumper.position.set(0, 1.25, 1.12);
      g.add(bumper);
      break;
    }

    case 'teacher_patrol': {
      const rig = createTeacherModel('patrol', textures.shadow);
      rig.root.rotation.y = Math.PI; // Facing toward the oncoming student!
      g.add(rig.root);
      break;
    }
  }

  return g;
}

export function createPickupModel(kind: PickupKind): THREE.Group {
  const g = new THREE.Group();
  switch (kind) {
    case 'samosa': {
      const mat = makeMat(0xf59e0b, 0.42, 0.12, 0xd97706, 0.35);
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.64, 3), mat);
      mesh.rotation.z = 0.25;
      g.add(mesh);
      break;
    }
    case 'pizza': {
      const cheese = new THREE.Mesh(
        new THREE.ConeGeometry(0.46, 0.68, 3),
        makeMat(0xfacc15, 0.4, 0.08, 0xeab308, 0.3),
      );
      cheese.rotation.x = Math.PI / 2;
      cheese.scale.set(1, 1, 0.28);
      g.add(cheese);
      const crust = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.16, 0.18),
        makeMat(0xd97706, 0.65, 0.04),
      );
      crust.position.z = -0.28;
      g.add(crust);
      const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 10), makeMat(0xef4444, 0.5, 0.05));
      pep.position.set(0, 0.04, 0.05);
      g.add(pep);
      break;
    }
    case 'energy': {
      const can = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.72, 12),
        makeMat(0x06b6d4, 0.2, 0.7, 0x22d3ee, 0.55),
      );
      g.add(can);
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.255, 0.255, 0.14, 12),
        makeMat(0xfacc15, 0.2, 0.3, 0xfacc15, 0.7),
      );
      g.add(ring);
      break;
    }
    case 'speed':
    case 'invisible':
    case 'shield': {
      const color = kind === 'speed' ? 0xfacc15 : kind === 'invisible' ? 0xc084fc : 0x22d3ee;
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42),
        makeMat(color, 0.18, 0.45, color, 0.9),
      );
      g.add(core);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.06, 8, 20),
        makeMat(0xffffff, 0.2, 0.5, color, 0.9),
      );
      g.add(halo);
      break;
    }
    case 'pass_bomb': {
      const orb = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.48, 1),
        makeMat(0xff2e93, 0.2, 0.4, 0xff2e93, 1.1),
      );
      g.add(orb);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.7, 0.08, 8, 20),
        makeMat(0xffd700, 0.2, 0.6, 0xffd700, 1.0),
      );
      g.add(ring);
      break;
    }
  }
  return g;
}

export function createProjectileModel(kind: ProjectileKind, textures: SchoolTextureBundle): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'homework') {
    const mat = new THREE.MeshStandardMaterial({
      map: textures.homework,
      roughness: 0.4,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 1.15), mat);
    g.add(sheet);
  } else if (kind === 'chalk') {
    const chalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.95, 10),
      makeMat(0xf8fafc, 0.7, 0.05, 0x38bdf8, 0.35),
    );
    chalk.rotation.x = Math.PI / 2;
    g.add(chalk);
  } else {
    const orb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.46),
      makeMat(0xff2e93, 0.2, 0.3, 0xff2e93, 1.2),
    );
    g.add(orb);
  }
  return g;
}

export function createHallwaySegment(
  cfg: SchoolLevelConfig,
  textures: SchoolTextureBundle,
  segmentIdx: number,
): THREE.Group {
  const seg = new THREE.Group();
  const SEG_LEN = 18;
  const CORRIDOR_W = 10.6;
  const WALL_H = 7.4;
  const pal = cfg.palette;

  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.floor,
    roughness: 0.35,
    metalness: 0.12,
  });
  const wallMat = makeMat(pal.wallHex, 0.68, 0.08);
  const accentWallMat = makeMat(pal.wallAccentHex, 0.58, 0.14);
  const neonMat = makeMat(pal.neonHex, 0.2, 0.2, pal.neonHex, 1.25);
  const lockerMat = makeMat(pal.lockerHex, 0.34, 0.52);
  const woodMat = makeMat(0xa86935, 0.55, 0.06);
  const metalMat = makeMat(0x94a3b8, 0.25, 0.8);
  const classroomFloorMat = makeMat(0x1f1435, 0.6, 0.08);

  // Main 3-lane school hallway floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(CORRIDOR_W, SEG_LEN), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  seg.add(floor);

  // Ceiling slab + glowing architectural ribs + neon light strips
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(CORRIDOR_W + 8, SEG_LEN),
    makeMat(pal.skyHex, 0.85, 0.05),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = WALL_H;
  seg.add(ceiling);

  for (const rz of [-6, 0, 6]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(CORRIDOR_W + 0.6, 0.36, 0.48), accentWallMat);
    rib.position.set(0, WALL_H - 0.18, rz);
    seg.add(rib);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 0.22), neonMat);
    lamp.position.set(0, WALL_H - 0.38, rz);
    seg.add(lamp);
  }

  // Left & Right 3D Open Classrooms + Lockers + Science Labs + Bookshelves!
  for (const side of [-1, 1] as const) {
    const wallX = side * (CORRIDOR_W / 2);

    // Lower baseboard & glowing neon rail along the corridor
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, SEG_LEN), neonMat);
    rail.position.set(wallX - side * 0.08, 0.26, 0);
    seg.add(rail);

    // Front & back structural columns framing the open 3D classroom window/archway!
    for (const pz of [-8.2, 8.2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.7, WALL_H, 1.6), accentWallMat);
      col.position.set(wallX, WALL_H / 2, pz);
      seg.add(col);
    }

    // Header lintel above open classroom bay
    const header = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.45, SEG_LEN - 1.6), wallMat);
    header.position.set(wallX, WALL_H - 0.725, 0);
    seg.add(header);

    // Low corridor sill wall so you see right INTO the 3D classrooms as you sprint past!
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, SEG_LEN - 1.6), wallMat);
    sill.position.set(wallX, 0.475, 0);
    seg.add(sill);

    // Recessed 3D Classroom Room Bay (depth = 5.4 units off each side of the corridor!)
    const roomCenterX = wallX + side * 2.9;
    const roomFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.8, SEG_LEN), classroomFloorMat);
    roomFloor.rotation.x = -Math.PI / 2;
    roomFloor.position.set(roomCenterX, 0.02, 0);
    seg.add(roomFloor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, WALL_H, SEG_LEN), wallMat);
    backWall.position.set(wallX + side * 5.7, WALL_H / 2, 0);
    seg.add(backWall);

    // Alternate Classroom Interior Themes by segment index so the school feels HUGE & varied!
    const roomType = (segmentIdx + (side === 1 ? 1 : 0)) % 3;

    if (roomType === 0) {
      // FULL 3D CLASSROOM: Chalkboard on back wall + 2 rows of 3D desks & chairs!
      const boardMat = new THREE.MeshStandardMaterial({
        map: segmentIdx % 2 === 0 ? textures.chalkboardA : textures.chalkboardB,
        roughness: 0.45,
        metalness: 0.05,
      });
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 5.4), boardMat);
      board.position.set(wallX + side * 5.42, 3.1, 0);
      seg.add(board);

      for (const dz of [-4.2, 0, 4.2]) {
        const desk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 2.2), woodMat);
        desk.position.set(wallX + side * 2.4, 1.05, dz);
        seg.add(desk);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 0.16), metalMat);
        leg.position.set(wallX + side * 2.4, 0.5, dz);
        seg.add(leg);
      }
    } else if (roomType === 1) {
      // 3D SCHOOL LOCKER BANK + SCIENCE LAB BENCH WITH GLOWING FLASKS!
      for (let i = 0; i < 6; i++) {
        const lk = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.3, 1.9), lockerMat);
        lk.position.set(wallX + side * 4.8, 1.65, -5.8 + i * 2.3);
        seg.add(lk);
      }
      const labBench = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 7.2), makeMat(0x1e293b, 0.35, 0.4));
      labBench.position.set(wallX + side * 2.2, 0.58, 0);
      seg.add(labBench);
      const flaskMat = makeMat(0x84cc16, 0.15, 0.15, 0x84cc16, 1.1);
      const cyanFlaskMat = makeMat(0x22d3ee, 0.15, 0.15, 0x22d3ee, 1.1);
      for (let i = -2; i <= 2; i++) {
        const flask = new THREE.Mesh(
          new THREE.ConeGeometry(0.28, 0.72, 8),
          i % 2 === 0 ? flaskMat : cyanFlaskMat,
        );
        flask.position.set(wallX + side * 2.2, 1.52, i * 1.45);
        seg.add(flask);
      }
    } else {
      // 3D LIBRARY BOOKSHELVES + COLORFUL BOOK ROWS!
      const shelfColors = [0xff2e93, 0x22d3ee, 0xfacc15, 0x34d399];
      for (const bz of [-4.6, 0, 4.6]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 4.1, 3.6), woodMat);
        frame.position.set(wallX + side * 4.6, 2.05, bz);
        seg.add(frame);
        for (let row = 0; row < 3; row++) {
          const books = new THREE.Mesh(
            new THREE.BoxGeometry(1.12, 0.65, 3.1),
            makeMat(shelfColors[(row + segmentIdx) % shelfColors.length], 0.45, 0.08),
          );
          books.position.set(wallX + side * 4.45, 1.15 + row * 1.15, bz);
          seg.add(books);
        }
      }
    }

    // Glowing room ceiling tube inside each 3D classroom so interiors pop!
    const roomLight = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 10), neonMat);
    roomLight.position.set(roomCenterX, WALL_H - 0.25, 0);
    seg.add(roomLight);
  }

  return seg;
}

export function createEntranceArchway(
  level: number,
  schoolName: string,
  accentCss: string,
  accentHex: number,
  anisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const pillarMat = makeMat(0x2e1065, 0.42, 0.25);
  const neonMat = makeMat(accentHex, 0.2, 0.2, accentHex, 1.2);

  for (const sx of [-5.2, 5.2]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.05, 7.2, 1.15), pillarMat);
    p.position.set(sx, 3.6, 0);
    g.add(p);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7.0, 1.22), neonMat);
    strip.position.set(sx - Math.sign(sx) * 0.54, 3.6, 0);
    g.add(strip);
  }

  const signTex = createBannerTexture(
    `LEVEL ${level} · WELCOME TO SCHOOL`,
    schoolName.toUpperCase(),
    accentCss,
    anisotropy,
  );
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.35,
    metalness: 0.1,
    emissive: accentHex,
    emissiveIntensity: 0.18,
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.65, 0.5), signMat);
  sign.position.set(0, 6.25, 0);
  g.add(sign);
  return g;
}

export function createExitGate(anisotropy: number): ExitGateRig {
  const root = new THREE.Group();
  const goldMat = makeMat(0xffd700, 0.24, 0.85, 0xfacc15, 0.45);
  const frameMat = makeMat(0x1e1b4b, 0.4, 0.35);

  for (const sx of [-5.0, 5.0]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.0, 6.4, 1.1), frameMat);
    p.position.set(sx, 3.2, 0);
    root.add(p);
  }

  const bannerTex = createBannerTexture('FREEDOM AHEAD!', 'SCHOOL EXIT GATE >>>', '#FFD700', anisotropy);
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 1.9, 0.6),
    new THREE.MeshStandardMaterial({
      map: bannerTex,
      roughness: 0.3,
      metalness: 0.15,
      emissive: 0xffd700,
      emissiveIntensity: 0.25,
    }),
  );
  banner.position.set(0, 5.3, 0);
  root.add(banner);

  // Double Golden Swinging Exit Doors
  const leftDoor = new THREE.Group();
  leftDoor.position.set(-4.5, 0, 0);
  const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.3, 0.32), goldMat);
  leftLeaf.position.set(2.2, 2.15, 0);
  leftDoor.add(leftLeaf);
  root.add(leftDoor);

  const rightDoor = new THREE.Group();
  rightDoor.position.set(4.5, 0, 0);
  const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.3, 0.32), goldMat);
  rightLeaf.position.set(-2.2, 2.15, 0);
  rightDoor.add(rightLeaf);
  root.add(rightDoor);

  return { root, leftDoor, rightDoor };
}
