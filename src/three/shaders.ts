import * as THREE from 'three';

/**
 * Physically inspired atmospheric Fresnel rim glow shader.
 * Intensifies toward the planetary limb and peaks on the sunward hemisphere.
 */
export function createAtmosphereMaterial(
  colorHex: string,
  sunDirection: THREE.Vector3,
  intensity = 0.72,
  power = 3.2
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uSunDir: { value: sunDirection.clone().normalize() },
      uIntensity: { value: intensity },
      uPower: { value: power },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalWorld;
      varying vec3 vViewDirWorld;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDirWorld = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uSunDir;
      uniform float uIntensity;
      uniform float uPower;

      varying vec3 vNormalWorld;
      varying vec3 vViewDirWorld;

      void main() {
        float fresnel = pow(1.0 - max(dot(vNormalWorld, vViewDirWorld), 0.0), uPower);
        float sunWrap = smoothstep(-0.35, 0.75, dot(vNormalWorld, uSunDir));
        float alpha = fresnel * (0.28 + 0.72 * sunWrap) * uIntensity;
        gl_FragColor = vec4(uColor * (1.0 + sunWrap * 0.45), alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

/**
 * Outer halo scattering sphere rendered on BackSide for cinematic aura.
 */
export function createOuterHaloMaterial(
  colorHex: string,
  sunDirection: THREE.Vector3,
  intensity = 0.46
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uSunDir: { value: sunDirection.clone().normalize() },
      uIntensity: { value: intensity },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalWorld;
      varying vec3 vViewDirWorld;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDirWorld = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uSunDir;
      uniform float uIntensity;

      varying vec3 vNormalWorld;
      varying vec3 vViewDirWorld;

      void main() {
        float rim = pow(clamp(0.68 - dot(-vNormalWorld, vViewDirWorld), 0.0, 1.0), 3.4);
        float sunSide = smoothstep(-0.5, 0.85, dot(vNormalWorld, uSunDir));
        float alpha = rim * (0.22 + 0.78 * sunSide) * uIntensity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.BackSide,
  });
}

/**
 * Earth night-side city lights masked cleanly by the solar terminator.
 */
export function createNightLightsMaterial(
  nightMap: THREE.Texture,
  sunDirection: THREE.Vector3
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: nightMap },
      uSunDir: { value: sunDirection.clone().normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalWorld;

      void main() {
        vUv = uv;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uSunDir;
      varying vec2 vUv;
      varying vec3 vNormalWorld;

      void main() {
        float ndl = dot(vNormalWorld, uSunDir);
        float nightMask = smoothstep(0.12, -0.25, ndl);
        vec3 lights = texture2D(uMap, vUv).rgb * nightMask * 1.45;
        float a = max(max(lights.r, lights.g), lights.b);
        gl_FragColor = vec4(lights, a);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

/**
 * Saturn ring shader with radial texture mapping AND analytic planet-shadow casting.
 */
export function createSaturnRingMaterial(
  ringMap: THREE.Texture,
  planetCenter: THREE.Vector3,
  planetRadius: number,
  innerRadius: number,
  outerRadius: number,
  sunDirection: THREE.Vector3
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uRingMap: { value: ringMap },
      uPlanetCenter: { value: planetCenter.clone() },
      uPlanetRadius: { value: planetRadius },
      uInnerRadius: { value: innerRadius },
      uOuterRadius: { value: outerRadius },
      uSunDir: { value: sunDirection.clone().normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uRingMap;
      uniform vec3 uPlanetCenter;
      uniform float uPlanetRadius;
      uniform float uInnerRadius;
      uniform float uOuterRadius;
      uniform vec3 uSunDir;

      varying vec3 vWorldPos;
      varying vec3 vLocalPos;

      void main() {
        float dist = length(vLocalPos.xy);
        float u = clamp((dist - uInnerRadius) / (uOuterRadius - uInnerRadius), 0.0, 1.0);
        vec4 tex = texture2D(uRingMap, vec2(u, 0.5));
        if (tex.a < 0.01) discard;

        // Analytic ray-sphere intersection from ring point toward sun for soft shadow
        vec3 oc = vWorldPos - uPlanetCenter;
        float proj = dot(oc, uSunDir);
        float shadow = 1.0;
        if (proj < 0.0) {
          float perpSq = dot(oc, oc) - proj * proj;
          float rSq = uPlanetRadius * uPlanetRadius;
          shadow = smoothstep(rSq * 0.88, rSq * 1.12, perpSq);
        }

        vec3 lit = tex.rgb * (0.14 + 0.92 * shadow);
        gl_FragColor = vec4(lit, tex.a * 0.94);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

/**
 * Subtle twinkling multi-color starfield shader.
 */
export function createStarfieldMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vColor = aColor;
        vTwinkle = 0.68 + 0.32 * sin(uTime * 1.6 + aPhase);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (180.0 / max(-mvPosition.z, 10.0));
        gl_PointSize = clamp(gl_PointSize, 0.9, 5.2);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float core = pow(1.0 - d * 2.0, 2.2);
        gl_FragColor = vec4(vColor, core * vTwinkle);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}
