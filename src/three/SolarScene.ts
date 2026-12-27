import * as THREE from 'three';
import { PLANETS, type PlanetData } from '../data/planets';
import { createMoonTexture, generatePlanetTextures } from './proceduralTextures';
import {
  createAtmosphereMaterial,
  createNightLightsMaterial,
  createOuterHaloMaterial,
  createSaturnRingMaterial,
  createStarfieldMaterial,
} from './shaders';

interface PlanetRig {
  data: PlanetData;
  root: THREE.Group;
  tiltGroup: THREE.Group;
  spinGroup: THREE.Group;
  cloudMesh?: THREE.Mesh;
  moonPivot?: THREE.Group;
  ringMesh?: THREE.Mesh;
  worldCenter: THREE.Vector3;
  dragYaw: number;
  dragPitch: number;
  dragVelX: number;
  dragVelY: number;
}

export interface SolarSceneCallbacks {
  onLoadProgress?: (progress: number, label: string) => void;
  onReady?: () => void;
  onTelemetry?: (data: { activeIndex: number; scrollProgress: number; distanceAU: number; camZ: number }) => void;
}

export class SolarScene {
  private container: HTMLElement;
  private callbacks: SolarSceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private rigs: PlanetRig[] = [];
  private starMaterial: THREE.ShaderMaterial;
  private starPoints: THREE.Points;
  private dustPoints: THREE.Points;
  private sunGroup: THREE.Group;
  private corridorLine?: THREE.Line;

  private sunDirection = new THREE.Vector3(-0.78, 0.28, 0.56).normalize();

  private targetScroll = 0; // 0 .. PLANETS.length + 1
  private currentScroll = 0;
  private motionPlaying = true;
  private openingProgress = 0; // 0 -> 1 on reveal
  private openingStarted = false;

  private mouseNdc = new THREE.Vector2(0, 0);
  private smoothMouse = new THREE.Vector2(0, 0);
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private animFrameId = 0;
  private lastTime = 0;
  private elapsedTime = 0;
  private lastTelemetryTime = 0;
  private disposed = false;

  // Reusable math objects to avoid GC pauses
  private tmpPos = new THREE.Vector3();
  private tmpLook = new THREE.Vector3();
  private smoothCamPos = new THREE.Vector3(0, 12, 36);
  private smoothCamLook = new THREE.Vector3(0, 0, -30);

  // Camera keyframes for smooth spline navigation
  private camKeyPositions: THREE.Vector3[] = [];
  private camKeyTargets: THREE.Vector3[] = [];

  constructor(container: HTMLElement, callbacks: SolarSceneCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#03050a', 0.0042);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 1400);
    this.camera.position.copy(this.smoothCamPos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // Lighting — crisp solar key light + subtle cosmic rim/fill
    const sunLight = new THREE.DirectionalLight('#fff5e6', 2.85);
    sunLight.position.copy(this.sunDirection).multiplyScalar(220);
    this.scene.add(sunLight);

    const coolRim = new THREE.DirectionalLight('#5c86d6', 0.55);
    coolRim.position.set(80, -30, -180);
    this.scene.add(coolRim);

    const ambient = new THREE.HemisphereLight('#233457', '#080b14', 0.34);
    this.scene.add(ambient);

    // Build starfield & ambient deep-space dust
    this.starMaterial = createStarfieldMaterial();
    this.starPoints = this.buildStarfield();
    this.scene.add(this.starPoints);

    this.dustPoints = this.buildCosmicDust();
    this.scene.add(this.dustPoints);

    // Build distant glowing Sun corona anchor visible in hero & inner shots
    this.sunGroup = this.buildSunBeacon();
    this.scene.add(this.sunGroup);

    // Build procedural planets asynchronously in yielding steps so the opening UI stays silky 60fps
    this.initPlanetsAsync();

    // Events
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);

    this.lastTime = performance.now();
    this.animate(this.lastTime);
  }

  private buildStarfield(): THREE.Points {
    const count = 4200;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#dbe8ff'),
      new THREE.Color('#ffffff'),
      new THREE.Color('#fff2d9'),
      new THREE.Color('#a8c8ff'),
      new THREE.Color('#ffd3a6'),
    ];

    for (let i = 0; i < count; i++) {
      const r = 180 + Math.random() * 480;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.72;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 130;

      sizes[i] = 0.7 + Math.pow(Math.random(), 2.8) * 3.1;
      phases[i] = Math.random() * Math.PI * 2;

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    return new THREE.Points(geo, this.starMaterial);
  }

  private buildCosmicDust(): THREE.Points {
    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 32;
      positions[i * 3 + 2] = 20 - Math.random() * 320;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#9db9e8',
      size: 0.14,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return new THREE.Points(geo, mat);
  }

  private buildSunBeacon(): THREE.Group {
    const group = new THREE.Group();
    group.position.set(-48, 22, 16);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255, 252, 240, 1)');
    grad.addColorStop(0.12, 'rgba(255, 224, 168, 0.92)');
    grad.addColorStop(0.32, 'rgba(255, 166, 86, 0.32)');
    grad.addColorStop(0.65, 'rgba(130, 108, 210, 0.08)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const spriteMat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(42, 42, 1);
    group.add(sprite);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 32, 32),
      new THREE.MeshBasicMaterial({ color: '#fff4da' })
    );
    group.add(core);

    return group;
  }

  private async initPlanetsAsync() {
    const nextFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 18));

    const corridorPoints: THREE.Vector3[] = [];
    const moonTex = createMoonTexture();

    for (let i = 0; i < PLANETS.length; i++) {
      if (this.disposed) return;
      const p = PLANETS[i];
      this.callbacks.onLoadProgress?.(
        Math.round(((i + 0.3) / PLANETS.length) * 100),
        `Synthesizing ${p.name}`
      );
      await nextFrame();
      if (this.disposed) return;

      const textures = generatePlanetTextures(p.id);
      const rig = this.createPlanetRig(p, textures, moonTex);
      this.rigs.push(rig);
      this.scene.add(rig.root);
      corridorPoints.push(rig.worldCenter.clone());

      this.callbacks.onLoadProgress?.(
        Math.round(((i + 1) / PLANETS.length) * 100),
        `${p.name} online`
      );
    }

    // Subtle hairline orbital trajectory connecting all 7 worlds
    const curve = new THREE.CatmullRomCurve3(corridorPoints);
    const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(260));
    const lineMat = new THREE.LineBasicMaterial({
      color: '#5a78ad',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    this.corridorLine = new THREE.Line(lineGeo, lineMat);
    this.scene.add(this.corridorLine);

    // Subtle asteroid cluster between Mars (3) and Jupiter (4)
    this.buildAsteroidBelt(
      new THREE.Vector3().lerpVectors(this.rigs[3].worldCenter, this.rigs[4].worldCenter, 0.5)
    );

    this.buildCameraKeyframes();
    this.openingStarted = true;
    this.callbacks.onReady?.();
  }

  private buildAsteroidBelt(center: THREE.Vector3) {
    const count = 240;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const rad = 7 + Math.random() * 14;
      positions[i * 3] = center.x + Math.cos(a) * rad * 1.4;
      positions[i * 3 + 1] = center.y + (Math.random() - 0.5) * 4.5;
      positions[i * 3 + 2] = center.z + Math.sin(a) * rad * 0.6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#b8a898',
      size: 0.22,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.scene.add(new THREE.Points(geo, mat));
  }

  private createPlanetRig(
    data: PlanetData,
    textures: ReturnType<typeof generatePlanetTextures>,
    moonTex: THREE.CanvasTexture
  ): PlanetRig {
    const root = new THREE.Group();
    const isDesktop = window.innerWidth > 768;
    const widthScale = window.innerWidth >= 1200 ? 1.15 : 1.32;
    const worldX = data.stagePosition[0] + (isDesktop ? data.planetOffsetX * widthScale : 0);
    const worldCenter = new THREE.Vector3(worldX, data.stagePosition[1], data.stagePosition[2]);
    root.position.copy(worldCenter);

    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = THREE.MathUtils.degToRad(data.axialTilt === 177.4 ? 2.6 : data.axialTilt);
    root.add(tiltGroup);

    const spinGroup = new THREE.Group();
    tiltGroup.add(spinGroup);

    const sphereGeo = new THREE.SphereGeometry(data.sceneRadius, 72, 72);
    const surfaceMat = new THREE.MeshStandardMaterial({
      map: textures.map,
      bumpMap: textures.bumpMap,
      bumpScale: data.id === 'mercury' ? 0.08 : data.id === 'mars' ? 0.06 : 0.035,
      roughnessMap: textures.roughnessMap,
      roughness: data.id === 'earth' ? 0.72 : data.id === 'jupiter' || data.id === 'saturn' ? 0.88 : 0.92,
      metalness: 0.04,
    });

    const surfaceMesh = new THREE.Mesh(sphereGeo, surfaceMat);
    spinGroup.add(surfaceMesh);

    // Subtle atmospheric Fresnel glow & outer aura tailored per planet
    const atmoConfigs: Record<string, { color: string; intensity: number; power: number; halo: number }> = {
      mercury: { color: '#c4b8aa', intensity: 0.22, power: 4.5, halo: 0.14 },
      venus: { color: '#f2ba72', intensity: 0.72, power: 2.8, halo: 0.42 },
      earth: { color: '#4da2ff', intensity: 0.92, power: 3.1, halo: 0.56 },
      mars: { color: '#e67850', intensity: 0.55, power: 3.4, halo: 0.34 },
      jupiter: { color: '#dfa472', intensity: 0.46, power: 3.6, halo: 0.28 },
      saturn: { color: '#edd4a2', intensity: 0.44, power: 3.7, halo: 0.28 },
      neptune: { color: '#3b7bff', intensity: 0.95, power: 2.9, halo: 0.58 },
    };
    const cfg = atmoConfigs[data.id] ?? atmoConfigs.earth;

    const atmoMesh = new THREE.Mesh(
      new THREE.SphereGeometry(data.sceneRadius * 1.032, 64, 64),
      createAtmosphereMaterial(cfg.color, this.sunDirection, cfg.intensity, cfg.power)
    );
    root.add(atmoMesh);

    const haloMesh = new THREE.Mesh(
      new THREE.SphereGeometry(data.sceneRadius * 1.24, 48, 48),
      createOuterHaloMaterial(cfg.color, this.sunDirection, cfg.halo)
    );
    root.add(haloMesh);

    // Earth special layers: dynamic clouds + night city lights + orbiting Moon
    let cloudMesh: THREE.Mesh | undefined;
    let moonPivot: THREE.Group | undefined;
    if (data.hasClouds && textures.cloudsMap) {
      const cloudMat = new THREE.MeshStandardMaterial({
        map: textures.cloudsMap,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        roughness: 1,
        metalness: 0,
      });
      cloudMesh = new THREE.Mesh(new THREE.SphereGeometry(data.sceneRadius * 1.016, 64, 64), cloudMat);
      tiltGroup.add(cloudMesh);
    }

    if (data.id === 'earth' && textures.nightMap) {
      const nightMesh = new THREE.Mesh(
        new THREE.SphereGeometry(data.sceneRadius * 1.005, 64, 64),
        createNightLightsMaterial(textures.nightMap, this.sunDirection)
      );
      spinGroup.add(nightMesh);
    }

    if (data.hasMoon) {
      moonPivot = new THREE.Group();
      moonPivot.rotation.z = 0.09;
      root.add(moonPivot);

      const moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 36, 36),
        new THREE.MeshStandardMaterial({
          map: moonTex,
          roughness: 0.96,
          metalness: 0.02,
        })
      );
      moonMesh.position.set(data.sceneRadius + 1.85, 0.3, 0.4);
      moonPivot.add(moonMesh);

      // Subtle moon orbit ring
      const mOrbitPts: THREE.Vector3[] = [];
      const mr = data.sceneRadius + 1.85;
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        mOrbitPts.push(new THREE.Vector3(Math.cos(a) * mr, 0, Math.sin(a) * mr));
      }
      const mOrbit = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(mOrbitPts),
        new THREE.LineBasicMaterial({ color: '#7ea8e8', transparent: true, opacity: 0.16 })
      );
      moonPivot.add(mOrbit);
    }

    // Saturn translucent multi-band rings with real shadow casting
    let ringMesh: THREE.Mesh | undefined;
    if (data.hasRings && textures.ringMap) {
      const innerR = data.sceneRadius * 1.28;
      const outerR = data.sceneRadius * 2.48;
      const ringGeo = new THREE.RingGeometry(innerR, outerR, 140, 1);
      const ringMat = createSaturnRingMaterial(
        textures.ringMap,
        worldCenter,
        data.sceneRadius * 0.985,
        innerR,
        outerR,
        this.sunDirection
      );
      ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      tiltGroup.add(ringMesh);
    }

    // Subtle delicate equatorial orbital halo accent ring for visual polish
    const refPts: THREE.Vector3[] = [];
    const rr = data.sceneRadius * (data.hasRings ? 2.85 : 1.75);
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      refPts.push(new THREE.Vector3(Math.cos(a) * rr, 0, Math.sin(a) * rr));
    }
    const refRing = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(refPts),
      new THREE.LineBasicMaterial({
        color: data.accent,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
      })
    );
    tiltGroup.add(refRing);

    // Random pleasant starting rotation phase
    spinGroup.rotation.y = data.id === 'jupiter' ? 0.9 : data.id === 'earth' ? 1.8 : Math.PI * 0.3;

    return {
      data,
      root,
      tiltGroup,
      spinGroup,
      cloudMesh,
      moonPivot,
      ringMesh,
      worldCenter,
      dragYaw: 0,
      dragPitch: 0,
      dragVelX: 0,
      dragVelY: 0,
    };
  }

  private buildCameraKeyframes() {
    this.camKeyPositions = [];
    this.camKeyTargets = [];

    const isMobile = window.innerWidth <= 768;

    // 0: Hero Grand Solar Vista looking down the sweeping planetary corridor
    this.camKeyPositions.push(new THREE.Vector3(isMobile ? 0 : -4.5, isMobile ? 2.2 : 1.8, -5.5));
    this.camKeyTargets.push(new THREE.Vector3(isMobile ? 0 : 1.8, -0.4, -34));

    // 1..7: Individual planet focus compositions
    for (const rig of this.rigs) {
      const p = rig.data;
      const dist = isMobile ? p.cameraDistance * 1.38 : p.cameraDistance;
      const shiftX = isMobile ? 0 : -p.planetOffsetX * 0.72;
      const shiftY = isMobile ? -p.sceneRadius * 0.42 : 0;

      // Camera looks at stage anchor so planet rests naturally opposite the editorial text
      const target = new THREE.Vector3(
        p.stagePosition[0] + shiftX * 0.2,
        p.stagePosition[1] + shiftY,
        p.stagePosition[2]
      );
      const pos = new THREE.Vector3(
        p.stagePosition[0] + shiftX * 0.55,
        p.stagePosition[1] + p.cameraElevation + (isMobile ? 0.65 : 0),
        p.stagePosition[2] + dist
      );
      this.camKeyPositions.push(pos);
      this.camKeyTargets.push(target);
    }

    // 8: Epilogue deep-space wide view looking softly back across Neptune & outer space
    const last = this.rigs[this.rigs.length - 1].data;
    this.camKeyPositions.push(new THREE.Vector3(last.stagePosition[0] + 10, 12, last.stagePosition[2] - 26));
    this.camKeyTargets.push(new THREE.Vector3(0, 0, -140));
  }

  public setScrollProgress(normalized: number) {
    const maxStage = PLANETS.length + 1; // 0 hero, 1..7 planets, 8 epilogue
    this.targetScroll = THREE.MathUtils.clamp(normalized * maxStage, 0, maxStage);
  }

  public setMotionPlaying(playing: boolean) {
    this.motionPlaying = playing;
  }

  private handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.starMaterial.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);

    const isDesktop = w > 768;
    const widthScale = w >= 1200 ? 1.15 : 1.32;
    for (const rig of this.rigs) {
      const worldX = rig.data.stagePosition[0] + (isDesktop ? rig.data.planetOffsetX * widthScale : 0);
      rig.worldCenter.set(worldX, rig.data.stagePosition[1], rig.data.stagePosition[2]);
      rig.root.position.copy(rig.worldCenter);
    }
    if (this.rigs.length === PLANETS.length) {
      this.buildCameraKeyframes();
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    this.mouseNdc.set((e.clientX / w) * 2 - 1, -(e.clientY / h) * 2 + 1);

    if (this.isDragging) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      const activeIdx = this.getActivePlanetRigIndex();
      const rig = this.rigs[activeIdx];
      if (rig) {
        rig.dragVelX = dx * 0.0085;
        rig.dragVelY = dy * 0.006;
        rig.dragYaw += rig.dragVelX;
        rig.dragPitch = THREE.MathUtils.clamp(rig.dragPitch + rig.dragVelY, -0.55, 0.55);
      }
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.isDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerUp = () => {
    this.isDragging = false;
  };

  private getActivePlanetRigIndex(): number {
    const stageIdx = Math.round(this.currentScroll) - 1;
    return THREE.MathUtils.clamp(stageIdx, 0, Math.max(0, this.rigs.length - 1));
  }

  private sampleCameraTrack(stageVal: number, outPos: THREE.Vector3, outLook: THREE.Vector3) {
    const maxIdx = this.camKeyPositions.length - 1;
    if (maxIdx < 1) return;

    const clamped = THREE.MathUtils.clamp(stageVal, 0, maxIdx);
    const i = Math.min(Math.floor(clamped), maxIdx - 1);
    const t = clamped - i;
    // Quintic smoothstep creates buttery arrival & departure easing at each planet
    const smoothT = t * t * t * (t * (t * 6 - 15) + 10);

    outPos.lerpVectors(this.camKeyPositions[i], this.camKeyPositions[i + 1], smoothT);
    outLook.lerpVectors(this.camKeyTargets[i], this.camKeyTargets[i + 1], smoothT);

    // Add gentle cinematic sweeping arc laterally during transitions between worlds
    const arc = Math.sin(t * Math.PI);
    outPos.x += arc * (i % 2 === 0 ? 3.2 : -3.2);
    outPos.y += arc * 1.1;
  }

  private animate = (now: number) => {
    if (this.disposed) return;
    this.animFrameId = requestAnimationFrame(this.animate);

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsedTime += dt;

    // Frame-rate-independent smooth damping
    const scrollDamp = 1 - Math.exp(-5.2 * dt);
    this.currentScroll += (this.targetScroll - this.currentScroll) * scrollDamp;

    const mouseDamp = 1 - Math.exp(-4.0 * dt);
    this.smoothMouse.lerp(this.mouseNdc, mouseDamp);

    if (this.openingStarted && this.openingProgress < 1) {
      this.openingProgress = Math.min(1, this.openingProgress + dt * 0.55);
    }

    // Update twinkling starfield shader
    this.starMaterial.uniforms.uTime.value = this.elapsedTime;
    this.dustPoints.rotation.y = Math.sin(this.elapsedTime * 0.03) * 0.04;

    // Rotate planets & apply interactive drag inertia
    for (const rig of this.rigs) {
      if (this.motionPlaying) {
        rig.spinGroup.rotation.y += rig.data.rotationSpeed * dt * 0.48;
        if (rig.cloudMesh) rig.cloudMesh.rotation.y += rig.data.rotationSpeed * dt * 0.62;
        if (rig.moonPivot) rig.moonPivot.rotation.y += dt * 0.24;
      }

      // Gentle decay on user drag velocity
      if (!this.isDragging) {
        rig.dragYaw += rig.dragVelX;
        rig.dragPitch = THREE.MathUtils.clamp(rig.dragPitch + rig.dragVelY, -0.55, 0.55);
        const dragDecay = Math.exp(-4.5 * dt);
        rig.dragVelX *= dragDecay;
        rig.dragVelY *= dragDecay;
      }
      rig.spinGroup.rotation.y += rig.dragVelX * 0.35;
      rig.tiltGroup.rotation.x += (rig.dragPitch - rig.tiltGroup.rotation.x) * (1 - Math.exp(-6 * dt));
    }

    // Compute camera path with smooth opening warp arrival
    if (this.camKeyPositions.length >= 2) {
      this.sampleCameraTrack(this.currentScroll, this.tmpPos, this.tmpLook);

      // Opening arrival glide eases smoothly from deep vista
      const introEase = 1 - Math.pow(1 - this.openingProgress, 3);
      const introZ = (1 - introEase) * 26;
      const introY = (1 - introEase) * 7.5;

      // Subtle parallax breathing offset
      const px = this.smoothMouse.x * 0.85;
      const py = this.smoothMouse.y * 0.48;
      this.tmpPos.x += px;
      this.tmpPos.y += py + introY;
      this.tmpPos.z += introZ;

      const camDamp = 1 - Math.exp(-7.0 * dt);
      this.smoothCamPos.lerp(this.tmpPos, camDamp);
      this.smoothCamLook.lerp(this.tmpLook, camDamp);

      this.camera.position.copy(this.smoothCamPos);
      this.camera.lookAt(this.smoothCamLook);
    }

    // Keep subtle distant sun anchored visually toward upper left corner for continuity
    this.sunGroup.position.set(
      this.camera.position.x - 52,
      this.camera.position.y + 24,
      this.camera.position.z - 68
    );

    this.renderer.render(this.scene, this.camera);

    // Emit lightweight telemetry throttled ~12Hz
    if (now - this.lastTelemetryTime > 85) {
      this.lastTelemetryTime = now;
      const maxStage = PLANETS.length + 1;
      const norm = this.currentScroll / maxStage;
      const activeIdx = this.getActivePlanetRigIndex();
      const au = this.interpolateAU(this.currentScroll);
      this.callbacks.onTelemetry?.({
        activeIndex: this.currentScroll < 0.45 ? -1 : activeIdx,
        scrollProgress: norm,
        distanceAU: au,
        camZ: this.camera.position.z,
      });
    }
  };

  private interpolateAU(stageVal: number): number {
    if (stageVal <= 1) return PLANETS[0].distanceAU * THREE.MathUtils.clamp(stageVal, 0.25, 1);
    const idx = Math.min(Math.floor(stageVal) - 1, PLANETS.length - 2);
    const t = THREE.MathUtils.clamp(stageVal - 1 - idx, 0, 1);
    return THREE.MathUtils.lerp(PLANETS[idx].distanceAU, PLANETS[idx + 1].distanceAU, t);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.animFrameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m) {
            if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
            m.dispose();
          }
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
