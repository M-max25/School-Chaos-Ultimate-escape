import * as THREE from 'three';

export interface SchoolTextureBundle {
  floor: THREE.CanvasTexture;
  chalkboardA: THREE.CanvasTexture;
  chalkboardB: THREE.CanvasTexture;
  slideSign: THREE.CanvasTexture;
  homework: THREE.CanvasTexture;
  shadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createFloorTexture(
  colorA: string,
  colorB: string,
  accentCss: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const cols = 6;
  const rows = 6;
  const cw = c.width / cols;
  const ch = c.height / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(col * cw, r * ch, cw, ch);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 2;
      ctx.strokeRect(col * cw + 1, r * ch + 1, cw - 2, ch - 2);
    }
  }

  // Crisp glowing Subway-Surfers-style 3-lane divider tracks
  const laneDividers = [c.width * (1 / 3), c.width * (2 / 3)];
  for (const x of laneDividers) {
    ctx.fillStyle = accentCss;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(x - 8, 0, 16, c.height);
    ctx.globalAlpha = 0.92;
    for (let y = 14; y < c.height; y += 64) {
      ctx.fillRect(x - 3, y, 6, 36);
    }
  }
  ctx.globalAlpha = 1;

  // Outer glowing edge curbs
  ctx.fillStyle = accentCss;
  ctx.fillRect(0, 0, 12, c.height);
  ctx.fillRect(c.width - 12, 0, 12, c.height);

  return finalizeColorTexture(c, anisotropy, 1, 2);
}

export function createChalkboardTexture(
  heading: string,
  line2: string,
  accentCss: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#153227';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle chalk dust smudges
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.arc(40 + i * 30, 60 + ((i * 53) % 140), 26, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wooden frame
  ctx.strokeStyle = '#925c2c';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, c.width - 18, c.height - 18);

  // Chalk writing
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(heading, c.width / 2, 102);

  ctx.fillStyle = accentCss;
  ctx.font = 'bold 28px monospace';
  ctx.fillText(line2, c.width / 2, 170);

  return finalizeColorTexture(c, anisotropy);
}

export function createBannerTexture(
  topLine: string,
  mainLine: string,
  accentCss: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 256);
  ctx.fillStyle = '#170a2b';
  ctx.fillRect(0, 0, c.width, c.height);

  // Neon double border
  ctx.strokeStyle = accentCss;
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, c.width - 24, c.height - 24);

  ctx.fillStyle = accentCss;
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(topLine, c.width / 2, 74, c.width - 90);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 58px sans-serif';
  ctx.fillText(mainLine, c.width / 2, 166, c.width - 96);

  return finalizeColorTexture(c, anisotropy);
}

export function createHomeworkTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 3;
  for (let y = 36; y < 236; y += 26) {
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(236, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f43f5e';
  ctx.beginPath();
  ctx.moveTo(52, 0);
  ctx.lineTo(52, 256);
  ctx.stroke();

  ctx.fillStyle = '#ef4444';
  ctx.font = '900 120px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('F-', 145, 134);

  return finalizeColorTexture(c, anisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  grad.addColorStop(0, 'rgba(6, 2, 16, 0.72)');
  grad.addColorStop(0.65, 'rgba(6, 2, 16, 0.35)');
  grad.addColorStop(1, 'rgba(6, 2, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSchoolTextureBundle(
  floorA: string,
  floorB: string,
  accentCss: string,
  anisotropy: number,
): SchoolTextureBundle {
  const floor = createFloorTexture(floorA, floorB, accentCss, anisotropy);
  const chalkboardA = createChalkboardTexture('MATH 101', '2 + 2 = ESCAPE!!', accentCss, anisotropy);
  const chalkboardB = createChalkboardTexture('POP QUIZ!', 'NO RUNNING IN HALLS!', '#FACC15', anisotropy);
  const slideSign = createBannerTexture('WATCH YOUR HEAD!', 'SLIDE UNDER!', '#FACC15', anisotropy);
  const homework = createHomeworkTexture(anisotropy);
  const shadow = createContactShadowTexture();

  return {
    floor,
    chalkboardA,
    chalkboardB,
    slideSign,
    homework,
    shadow,
    dispose: () => {
      floor.dispose();
      chalkboardA.dispose();
      chalkboardB.dispose();
      slideSign.dispose();
      homework.dispose();
      shadow.dispose();
    },
  };
}
