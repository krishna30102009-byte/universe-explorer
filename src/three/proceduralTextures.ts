import * as THREE from 'three';

/**
 * Deterministic seeded PRNG for consistent planetary geography across sessions.
 */
function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Smooth 3D value noise so equirectangular sphere sampling wraps seamlessly
 * with zero vertical seam at longitude 0 / 2pi.
 */
function makeNoise3D(seed: number) {
  const rng = createRng(seed);
  const perm = new Uint8Array(512);
  const vals = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    vals[i] = rng();
    perm[i] = i;
  }
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = perm[i];
    perm[i] = perm[j];
    perm[j] = t;
  }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];

  const hash = (x: number, y: number, z: number) => {
    const h = perm[(perm[(perm[x & 255] + (y & 255)) & 255] + (z & 255)) & 255];
    return vals[h];
  };

  const fade = (t: number) => t * t * (3 - 2 * t);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  const noise = (x: number, y: number, z: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    const xf = fade(x - xi);
    const yf = fade(y - yi);
    const zf = fade(z - zi);

    const c000 = hash(xi, yi, zi);
    const c100 = hash(xi + 1, yi, zi);
    const c010 = hash(xi, yi + 1, zi);
    const c110 = hash(xi + 1, yi + 1, zi);
    const c001 = hash(xi, yi, zi + 1);
    const c101 = hash(xi + 1, yi, zi + 1);
    const c011 = hash(xi, yi + 1, zi + 1);
    const c111 = hash(xi + 1, yi + 1, zi + 1);

    const x00 = lerp(c000, c100, xf);
    const x10 = lerp(c010, c110, xf);
    const x01 = lerp(c001, c101, xf);
    const x11 = lerp(c011, c111, xf);

    return lerp(lerp(x00, x10, yf), lerp(x01, x11, yf), zf);
  };

  const fbm = (x: number, y: number, z: number, octaves = 4) => {
    let amp = 0.5;
    let freq = 1;
    let sum = 0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += noise(x * freq, y * freq, z * freq) * amp;
      norm += amp;
      freq *= 2.04;
      amp *= 0.5;
    }
    return sum / norm;
  };

  return { noise, fbm };
}

function clamp(v: number, min = 0, max = 1) {
  return v < min ? min : v > max ? max : v;
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = clamp(t);
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
}

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx, img: ctx.createImageData(w, h) };
}

function configureTexture(canvas: HTMLCanvasElement, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface PlanetTextureBundle {
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  cloudsMap?: THREE.CanvasTexture;
  nightMap?: THREE.CanvasTexture;
  ringMap?: THREE.CanvasTexture;
}

function sphereCoords(u: number, v: number): [number, number, number] {
  const phi = u * Math.PI * 2;
  const theta = v * Math.PI;
  const sinT = Math.sin(theta);
  return [sinT * Math.cos(phi), Math.cos(theta), sinT * Math.sin(phi)];
}

export function createMercuryTextures(): PlanetTextureBundle {
  const W = 512;
  const H = 256;
  const { fbm } = makeNoise3D(101);
  const rng = createRng(102);

  // Pre-generate crater centers on unit sphere
  const craters: Array<{ x: number; y: number; z: number; r: number; depth: number }> = [];
  for (let i = 0; i < 65; i++) {
    const theta = Math.acos(2 * rng() - 1);
    const phi = rng() * Math.PI * 2;
    craters.push({
      x: Math.sin(theta) * Math.cos(phi),
      y: Math.cos(theta),
      z: Math.sin(theta) * Math.sin(phi),
      r: 0.035 + Math.pow(rng(), 2.2) * 0.22,
      depth: 0.4 + rng() * 0.6,
    });
  }

  const col = makeCanvas(W, H);
  const bmp = makeCanvas(W, H);
  const cd = col.img.data;
  const bd = bmp.img.data;

  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const [sx, sy, sz] = sphereCoords(u, v);

      let n = fbm(sx * 3.1 + 4, sy * 3.1 - 2, sz * 3.1 + 1, 5);
      const fine = fbm(sx * 11, sy * 11, sz * 11, 3);
      let height = n * 0.72 + fine * 0.28;
      let ejecta = 0;

      for (let i = 0; i < craters.length; i++) {
        const c = craters[i];
        const dx = sx - c.x;
        const dy = sy - c.y;
        const dz = sz - c.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < c.r * 1.45) {
          const nd = dist / c.r;
          if (nd < 0.85) {
            height -= Math.cos((nd / 0.85) * Math.PI * 0.5) * 0.28 * c.depth;
          } else if (nd < 1.15) {
            const rim = Math.sin(((nd - 0.85) / 0.3) * Math.PI);
            height += rim * 0.14 * c.depth;
            ejecta = Math.max(ejecta, rim * 0.45 * c.depth);
          } else {
            ejecta = Math.max(ejecta, (1.45 - nd) * 0.3 * c.depth);
          }
        }
      }

      height = clamp(height);
      const base = mixRgb([84, 79, 75], [166, 158, 148], height);
      const dust = mixRgb(base, [205, 197, 188], ejecta * 0.65);

      const idx = (y * W + x) * 4;
      cd[idx] = dust[0];
      cd[idx + 1] = dust[1];
      cd[idx + 2] = dust[2];
      cd[idx + 3] = 255;

      const b = Math.round(height * 255);
      bd[idx] = b;
      bd[idx + 1] = b;
      bd[idx + 2] = b;
      bd[idx + 3] = 255;
    }
  }

  col.ctx.putImageData(col.img, 0, 0);
  bmp.ctx.putImageData(bmp.img, 0, 0);

  return {
    map: configureTexture(col.canvas, true),
    bumpMap: configureTexture(bmp.canvas, false),
  };
}

export function createVenusTextures(): PlanetTextureBundle {
  const W = 512;
  const H = 256;
  const { fbm } = makeNoise3D(202);
  const col = makeCanvas(W, H);
  const bmp = makeCanvas(W, H);
  const cd = col.img.data;
  const bd = bmp.img.data;

  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    const lat = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const [sx, sy, sz] = sphereCoords(u, v);

      const swirl = fbm(sx * 2.2, sy * 4.5, sz * 2.2, 4);
      const chevron = fbm(
        sx * 1.9 + swirl * 1.4,
        sy * 7.2 + Math.cos(u * Math.PI * 2) * 0.25,
        sz * 1.9 - swirl * 1.2,
        5
      );
      const band = 0.5 + 0.5 * Math.sin(sy * 14 + chevron * 4.6);
      const val = clamp(chevron * 0.65 + band * 0.35);

      const deep = [148, 92, 44] as [number, number, number];
      const mid = [214, 165, 102] as [number, number, number];
      const high = [242, 219, 173] as [number, number, number];
      let rgb = val < 0.5 ? mixRgb(deep, mid, val * 2) : mixRgb(mid, high, (val - 0.5) * 2);
      // Slight pale haze at poles
      rgb = mixRgb(rgb, [235, 222, 198], Math.pow(lat, 3.2) * 0.45);

      const idx = (y * W + x) * 4;
      cd[idx] = rgb[0];
      cd[idx + 1] = rgb[1];
      cd[idx + 2] = rgb[2];
      cd[idx + 3] = 255;

      const b = Math.round(val * 255);
      bd[idx] = b;
      bd[idx + 1] = b;
      bd[idx + 2] = b;
      bd[idx + 3] = 255;
    }
  }

  col.ctx.putImageData(col.img, 0, 0);
  bmp.ctx.putImageData(bmp.img, 0, 0);
  return {
    map: configureTexture(col.canvas, true),
    bumpMap: configureTexture(bmp.canvas, false),
  };
}

export function createEarthTextures(): PlanetTextureBundle {
  const W = 768;
  const H = 384;
  const nCont = makeNoise3D(303);
  const nDetail = makeNoise3D(304);
  const nCloud = makeNoise3D(305);

  const col = makeCanvas(W, H);
  const bmp = makeCanvas(W, H);
  const rgh = makeCanvas(W, H);
  const cld = makeCanvas(W, H);
  const ngt = makeCanvas(W, H);

  const cd = col.img.data;
  const bd = bmp.img.data;
  const rd = rgh.img.data;
  const cldd = cld.img.data;
  const nd = ngt.img.data;

  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    const lat = Math.abs(v - 0.5) * 2; // 0 equator, 1 pole
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const [sx, sy, sz] = sphereCoords(u, v);

      const warp = nDetail.fbm(sx * 2.1 + 1.3, sy * 2.1 - 0.7, sz * 2.1, 3);
      const cont = nCont.fbm(sx * 2.0 + warp * 0.6, sy * 2.1 - warp * 0.4, sz * 2.0 + warp * 0.5, 5);
      const ridge = nDetail.fbm(sx * 8.5, sy * 8.5, sz * 8.5, 4);
      const moisture = nDetail.fbm(sx * 3.4 - 4.0, sy * 3.4 + 2.0, sz * 3.4, 3);

      const seaLevel = 0.505;
      const polarIce = clamp((lat - 0.79 + (cont - 0.5) * 0.14) / 0.11);
      const idx = (y * W + x) * 4;

      let rgb: [number, number, number];
      let bumpVal = 0;
      let roughVal = 0.28; // ocean gloss
      let cityIntensity = 0;

      if (cont < seaLevel) {
        const depth = clamp((seaLevel - cont) / 0.28);
        rgb = mixRgb([28, 108, 168], [8, 30, 74], Math.pow(depth, 0.75));
        bumpVal = 40;
        roughVal = 0.24;
      } else {
        const elev = clamp((cont - seaLevel) / 0.34);
        const h = clamp(elev * 0.75 + ridge * 0.32);
        const tropicalForest = mixRgb([36, 92, 54], [62, 118, 66], ridge);
        const desert = mixRgb([184, 152, 106], [150, 118, 82], ridge);
        const desertBand = Math.exp(-Math.pow((lat - 0.28) / 0.16, 2)) * clamp(1.1 - moisture * 1.35);
        rgb = mixRgb(tropicalForest, desert, desertBand);
        if (h > 0.58) {
          rgb = mixRgb(rgb, [118, 112, 106], clamp((h - 0.58) / 0.26));
        }
        if (h > 0.8) {
          rgb = mixRgb(rgb, [235, 240, 246], clamp((h - 0.8) / 0.16));
        }
        bumpVal = Math.round(90 + h * 165);
        roughVal = 0.82;

        // Subtle coastal city light clusters on lower elevations away from poles
        if (elev < 0.22 && lat < 0.68) {
          const cluster = nDetail.noise(sx * 24, sy * 24, sz * 24);
          if (cluster > 0.63) {
            cityIntensity = clamp((cluster - 0.63) * 4.5) * (1 - elev / 0.24);
          }
        }
      }

      if (polarIce > 0) {
        rgb = mixRgb(rgb, [228, 236, 245], polarIce);
        roughVal = roughVal * (1 - polarIce) + 0.72 * polarIce;
        bumpVal = Math.max(bumpVal, Math.round(140 * polarIce));
      }

      cd[idx] = rgb[0];
      cd[idx + 1] = rgb[1];
      cd[idx + 2] = rgb[2];
      cd[idx + 3] = 255;

      bd[idx] = bumpVal;
      bd[idx + 1] = bumpVal;
      bd[idx + 2] = bumpVal;
      bd[idx + 3] = 255;

      const rByte = Math.round(roughVal * 255);
      rd[idx] = rByte;
      rd[idx + 1] = rByte;
      rd[idx + 2] = rByte;
      rd[idx + 3] = 255;

      // Swirling cloud layer
      const cWarp = nCloud.fbm(sx * 2.4, sy * 2.8, sz * 2.4, 3);
      const cloudN = nCloud.fbm(sx * 3.6 + cWarp * 1.1, sy * 5.2, sz * 3.6 - cWarp * 0.9, 5);
      const cloudAlpha = clamp((cloudN - 0.48) * 3.1);
      cldd[idx] = 248;
      cldd[idx + 1] = 250;
      cldd[idx + 2] = 255;
      cldd[idx + 3] = Math.round(cloudAlpha * 215);

      // Night lights (warm amber clusters)
      nd[idx] = Math.round(255 * cityIntensity);
      nd[idx + 1] = Math.round(196 * cityIntensity);
      nd[idx + 2] = Math.round(118 * cityIntensity);
      nd[idx + 3] = 255;
    }
  }

  col.ctx.putImageData(col.img, 0, 0);
  bmp.ctx.putImageData(bmp.img, 0, 0);
  rgh.ctx.putImageData(rgh.img, 0, 0);
  cld.ctx.putImageData(cld.img, 0, 0);
  ngt.ctx.putImageData(ngt.img, 0, 0);

  return {
    map: configureTexture(col.canvas, true),
    bumpMap: configureTexture(bmp.canvas, false),
    roughnessMap: configureTexture(rgh.canvas, false),
    cloudsMap: configureTexture(cld.canvas, true),
    nightMap: configureTexture(ngt.canvas, true),
  };
}

export function createMarsTextures(): PlanetTextureBundle {
  const W = 512;
  const H = 256;
  const { fbm } = makeNoise3D(404);
  const col = makeCanvas(W, H);
  const bmp = makeCanvas(W, H);
  const cd = col.img.data;
  const bd = bmp.img.data;

  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    const lat = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const [sx, sy, sz] = sphereCoords(u, v);

      const macro = fbm(sx * 2.4 + 2, sy * 2.2, sz * 2.4 - 1, 5);
      const fine = fbm(sx * 10, sy * 10, sz * 10, 4);
      // Equatorial canyon scar echoing Valles Marineris
      const canyonMask =
        Math.exp(-Math.pow((v - 0.53) / 0.045, 2)) *
        Math.exp(-Math.pow((u - 0.44) / 0.14, 2));
      const h = clamp(macro * 0.72 + fine * 0.28 - canyonMask * 0.42);

      const darkBasalt = [110, 56, 38] as [number, number, number];
      const rust = [188, 92, 54] as [number, number, number];
      const ochre = [224, 146, 98] as [number, number, number];
      let rgb = h < 0.45 ? mixRgb(darkBasalt, rust, h / 0.45) : mixRgb(rust, ochre, (h - 0.45) / 0.55);

      const ice = clamp((lat - 0.87 + (macro - 0.5) * 0.08) / 0.06);
      if (ice > 0) {
        rgb = mixRgb(rgb, [238, 228, 220], ice);
      }

      const idx = (y * W + x) * 4;
      cd[idx] = rgb[0];
      cd[idx + 1] = rgb[1];
      cd[idx + 2] = rgb[2];
      cd[idx + 3] = 255;

      const b = Math.round(h * 255);
      bd[idx] = b;
      bd[idx + 1] = b;
      bd[idx + 2] = b;
      bd[idx + 3] = 255;
    }
  }

  col.ctx.putImageData(col.img, 0, 0);
  bmp.ctx.putImageData(bmp.img, 0, 0);
  return {
    map: configureTexture(col.canvas, true),
    bumpMap: configureTexture(bmp.canvas, false),
  };
}

export function createJupiterTextures(): PlanetTextureBundle {
  const W = 768;
  const H = 384;
  const { fbm } = makeNoise3D(505);
  const col = makeCanvas(W, H);
  const cd = col.img.data;

  // Palette for alternating belts and zones
  const stops: Array<[number, number, number]> = [
    [136, 122, 114],
    [224, 206, 184],
    [186, 126, 86],
    [235, 222, 200],
    [168, 98, 66],
    [216, 184, 148],
    [194, 134, 92],
    [236, 220, 196],
    [152, 118, 98],
  ];

  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    const lat = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const [sx, sy, sz] = sphereCoords(u, v);

      const turb = fbm(sx * 4.5, sy * 12.0, sz * 4.5, 4);
      const eddy = fbm(sx * 9.0 + turb * 0.8, sy * 18.0, sz * 9.0, 3);
      const warpedV = clamp(v + (turb - 0.5) * 0.055 + (eddy - 0.5) * 0.022);

      const pos = warpedV * (stops.length - 1);
      const i0 = Math.floor(pos);
      const i1 = Math.min(stops.length - 1, i0 + 1);
      const t = pos - i0;
      let rgb = mixRgb(stops[i0], stops[i1], t * t * (3 - 2 * t));

      // Subtle festoons / dark wisps
      rgb = mixRgb(rgb, [142, 92, 62], clamp((eddy - 0.6) * 1.1));

      // Great Red Spot positioned at south tropical latitude
      const du = (u - 0.34) * 1.0;
      const dv = (v - 0.635) * 2.15;
      const dSpot = Math.sqrt(du * du + dv * dv);
      if (dSpot < 0.095) {
        const k = 1 - dSpot / 0.095;
        const swirl = 0.5 + 0.5 * Math.sin(Math.atan2(dv, du) * 3 + dSpot * 58);
        const spotCol = mixRgb([196, 86, 56], [228, 134, 92], swirl);
        rgb = mixRgb(rgb, spotCol, Math.pow(k, 0.72) * 0.92);
      }

      // Polar darkening with muted slate hue
      rgb = mixRgb(rgb, [112, 108, 114], Math.pow(lat, 2.8) * 0.55);

      const idx = (y * W + x) * 4;
      cd[idx] = rgb[0];
      cd[idx + 1] = rgb[1];
      cd[idx + 2] = rgb[2];
      cd[idx + 3] = 255;
    }
  }

  col.ctx.putImageData(col.img, 0, 0);
  return {
    map: configureTexture(col.canvas, true),
  };
}

export function createSaturnTextures(): PlanetTextureBundle {
  const W = 512;
  const H = 256;
  const { fbm } = makeNoise3D(606);
  const col = makeCanvas(W, H);
  const cd = col.img.data;

  const stops: Array<[number, number, number]> = [
    [138, 128, 108],
    [198, 180, 142],
    [226, 208, 168],
    [214, 190, 142],
    [238, 224, 188],
    [206, 178, 132],
    [224, 204, 160],
    [186, 166, 132],
    [134, 128, 116],
  ];

  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    const lat = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const [sx, sy, sz] = sphereCoords(u, v);

      const turb = fbm(sx * 3.0, sy * 16.0, sz * 3.0, 3);
      const warpedV = clamp(v + (turb - 0.5) * 0.022);
      const pos = warpedV * (stops.length - 1);
      const i0 = Math.floor(pos);
      const i1 = Math.min(stops.length - 1, i0 + 1);
      let rgb = mixRgb(stops[i0], stops[i1], pos - i0);

      // Faint polar blue-grey hexagonal tint
      rgb = mixRgb(rgb, [120, 132, 136], Math.pow(lat, 3.6) * 0.55);

      const idx = (y * W + x) * 4;
      cd[idx] = rgb[0];
      cd[idx + 1] = rgb[1];
      cd[idx + 2] = rgb[2];
      cd[idx + 3] = 255;
    }
  }
  col.ctx.putImageData(col.img, 0, 0);

  // High-detail radial ring strip (1024 x 64)
  const RW = 1024;
  const RH = 16;
  const ring = makeCanvas(RW, RH);
  const rd = ring.img.data;
  const rng = createRng(607);
  const fineGrain = new Float32Array(RW);
  for (let i = 0; i < RW; i++) fineGrain[i] = rng();

  for (let x = 0; x < RW; x++) {
    const t = x / (RW - 1); // 0 inner edge, 1 outer edge
    let alpha = 0;
    let rgb: [number, number, number] = [218, 198, 162];

    const ripple =
      0.5 +
      0.25 * Math.sin(t * 210) +
      0.15 * Math.sin(t * 470 + 1.1) +
      0.1 * fineGrain[x];

    // C Ring (inner faint crepe ring)
    if (t > 0.04 && t < 0.24) {
      alpha = 0.16 + 0.18 * ripple;
      rgb = mixRgb([128, 118, 104], [176, 160, 134], ripple);
    }
    // B Ring (bright dense main band)
    else if (t >= 0.24 && t < 0.6) {
      alpha = 0.68 + 0.26 * ripple;
      rgb = mixRgb([196, 174, 138], [244, 228, 194], ripple);
    }
    // Cassini Division (dramatic dark gap)
    else if (t >= 0.6 && t < 0.665) {
      alpha = 0.04;
      rgb = [90, 84, 78];
    }
    // A Ring (outer bright band with Encke Gap)
    else if (t >= 0.665 && t < 0.94) {
      if (t > 0.865 && t < 0.882) {
        alpha = 0.05;
      } else {
        alpha = 0.48 + 0.22 * ripple;
        rgb = mixRgb([178, 164, 138], [228, 212, 182], ripple);
      }
    }
    // F Ring (razor-thin outer arc)
    else if (t >= 0.96 && t < 0.978) {
      alpha = 0.34;
      rgb = [220, 208, 186];
    }

    // Smooth feathering on edges
    const edgeFade = clamp(t / 0.04) * clamp((1 - t) / 0.025);
    const aByte = Math.round(clamp(alpha * edgeFade) * 255);
    for (let y = 0; y < RH; y++) {
      const idx = (y * RW + x) * 4;
      rd[idx] = rgb[0];
      rd[idx + 1] = rgb[1];
      rd[idx + 2] = rgb[2];
      rd[idx + 3] = aByte;
    }
  }
  ring.ctx.putImageData(ring.img, 0, 0);

  return {
    map: configureTexture(col.canvas, true),
    ringMap: configureTexture(ring.canvas, true),
  };
}

export function createNeptuneTextures(): PlanetTextureBundle {
  const W = 512;
  const H = 256;
  const { fbm } = makeNoise3D(707);
  const col = makeCanvas(W, H);
  const cd = col.img.data;

  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    const lat = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const [sx, sy, sz] = sphereCoords(u, v);

      const flow = fbm(sx * 2.8, sy * 11.0, sz * 2.8, 4);
      const streak = fbm(sx * 4.2 + flow * 1.4, sy * 22.0, sz * 4.2, 3);
      const band = 0.5 + 0.5 * Math.sin(sy * 12 + flow * 3.2);

      let rgb = mixRgb([26, 62, 168], [58, 122, 240], clamp(band * 0.6 + flow * 0.4));
      // Deep south vortex
      const du = u - 0.58;
      const dv = (v - 0.6) * 2.0;
      const spotD = Math.sqrt(du * du + dv * dv);
      if (spotD < 0.08) {
        rgb = mixRgb(rgb, [16, 36, 108], Math.pow(1 - spotD / 0.08, 0.8) * 0.88);
      }

      // High-altitude white methane cirrus streaks
      if (streak > 0.69) {
        const w = clamp((streak - 0.69) * 3.6);
        rgb = mixRgb(rgb, [212, 232, 255], w * 0.72);
      }

      rgb = mixRgb(rgb, [20, 44, 124], Math.pow(lat, 2.8) * 0.4);

      const idx = (y * W + x) * 4;
      cd[idx] = rgb[0];
      cd[idx + 1] = rgb[1];
      cd[idx + 2] = rgb[2];
      cd[idx + 3] = 255;
    }
  }

  col.ctx.putImageData(col.img, 0, 0);
  return {
    map: configureTexture(col.canvas, true),
  };
}

export function createMoonTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 128;
  const { fbm } = makeNoise3D(909);
  const col = makeCanvas(W, H);
  const cd = col.img.data;

  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const [sx, sy, sz] = sphereCoords(u, v);
      const n = fbm(sx * 4.5, sy * 4.5, sz * 4.5, 4);
      const g = Math.round(92 + n * 124);
      const idx = (y * W + x) * 4;
      cd[idx] = g;
      cd[idx + 1] = g;
      cd[idx + 2] = Math.round(g * 0.98);
      cd[idx + 3] = 255;
    }
  }
  col.ctx.putImageData(col.img, 0, 0);
  return configureTexture(col.canvas, true);
}

export function generatePlanetTextures(id: string): PlanetTextureBundle {
  switch (id) {
    case 'mercury':
      return createMercuryTextures();
    case 'venus':
      return createVenusTextures();
    case 'earth':
      return createEarthTextures();
    case 'mars':
      return createMarsTextures();
    case 'jupiter':
      return createJupiterTextures();
    case 'saturn':
      return createSaturnTextures();
    case 'neptune':
      return createNeptuneTextures();
    default:
      return createMercuryTextures();
  }
}
