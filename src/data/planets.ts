export interface AtmosphereComponent {
  gas: string;
  formula: string;
  percentage: number;
  color: string;
}

export interface PlanetMetric {
  label: string;
  value: number;
  decimals?: number;
  unit: string;
  formattedFallback?: string;
}

export interface PlanetData {
  id: string;
  index: string;
  code: string;
  name: string;
  classification: string;
  tagline: string;
  description: string;
  accent: string;
  accentGlow: string;
  /** Which side the editorial copy rests on desktop so the 3D planet fills the opposite side */
  layout: 'left' | 'right';
  /** 3D visual radius in scene units (artistically scaled for clear viewing) */
  sceneRadius: number;
  /** Axial tilt in degrees */
  axialTilt: number;
  /** Rotation speed multiplier */
  rotationSpeed: number;
  /** Camera stage anchor in world space */
  stagePosition: [number, number, number];
  /** Offset of planet relative to stage center on desktop (negative = left, positive = right) */
  planetOffsetX: number;
  /** Camera distance from planet in stage view */
  cameraDistance: number;
  /** Camera subtle elevation in stage view */
  cameraElevation: number;
  /** Relative solar distance label */
  distanceAU: number;
  /** Key 4 HUD metrics shown with staggered arrival on scroll */
  metrics: PlanetMetric[];
  /** Deep telemetry inspector specifications */
  specs: {
    diameterKm: number;
    earthDiameterRatio: number;
    massKg: string;
    gravityMs2: number;
    escapeVelocityKms: number;
    orbitalPeriod: string;
    orbitalVelocityKms: number;
    dayLength: string;
    meanTempC: number;
    tempRangeC: string;
    moonsCount: number;
    notableMoons: string[];
    distanceMillionKm: number;
    discoveryNote: string;
    missionHighlight: string;
  };
  atmosphere: AtmosphereComponent[];
  features: string[];
  hasRings?: boolean;
  hasMoon?: boolean;
  hasClouds?: boolean;
}

export const PLANETS: PlanetData[] = [
  {
    id: 'mercury',
    index: '01',
    code: 'MER',
    name: 'Mercury',
    classification: 'TERRESTRIAL · INNERMOST',
    tagline: 'Scorched iron core wrapped in ancient silicate stone.',
    description:
      'Racing around the Sun faster than any other world, Mercury endures violent thermal swings across a heavily cratered crust shaped by billions of years of impacts and tectonic shrinkage.',
    accent: '#c9bfb2',
    accentGlow: 'rgba(201, 191, 178, 0.32)',
    layout: 'left',
    sceneRadius: 1.55,
    axialTilt: 0.03,
    rotationSpeed: 0.14,
    stagePosition: [0, 0, -24],
    planetOffsetX: 2.35,
    cameraDistance: 6.2,
    cameraElevation: 0.35,
    distanceAU: 0.39,
    metrics: [
      { label: 'Mean Distance', value: 57.9, decimals: 1, unit: 'M km' },
      { label: 'Diameter', value: 4879, decimals: 0, unit: 'km' },
      { label: 'Orbital Period', value: 88, decimals: 0, unit: 'days' },
      { label: 'Surface Temp', value: 167, decimals: 0, unit: '°C' },
    ],
    specs: {
      diameterKm: 4879,
      earthDiameterRatio: 0.38,
      massKg: '3.30 × 10²³ kg',
      gravityMs2: 3.7,
      escapeVelocityKms: 4.25,
      orbitalPeriod: '87.97 Earth days',
      orbitalVelocityKms: 47.36,
      dayLength: '58.6 Earth days',
      meanTempC: 167,
      tempRangeC: '−180 °C to +430 °C',
      moonsCount: 0,
      notableMoons: ['None'],
      distanceMillionKm: 57.9,
      discoveryNote: 'Known since antiquity as the Swift Planet across twilight skies.',
      missionHighlight: 'BepiColombo dual-orbiter scheduled to map magnetic and crustal anomalies in polar orbit.',
    },
    atmosphere: [
      { gas: 'Oxygen (exosphere)', formula: 'O₂', percentage: 42, color: '#d8d2c7' },
      { gas: 'Sodium', formula: 'Na', percentage: 29, color: '#e5b869' },
      { gas: 'Hydrogen', formula: 'H₂', percentage: 22, color: '#8fa3b8' },
      { gas: 'Helium / Trace', formula: 'He', percentage: 7, color: '#5c6670' },
    ],
    features: ['Caloris Impact Basin', 'Lobate Tectonic Scarps', 'Oversized Iron Core (85% radius)'],
  },
  {
    id: 'venus',
    index: '02',
    code: 'VEN',
    name: 'Venus',
    classification: 'TERRESTRIAL · SUPER-ROTATING',
    tagline: 'A luminous golden shroud masking a runaway greenhouse.',
    description:
      'Nearly Earth’s twin in mass and diameter, Venus spins backwards beneath unbroken sulfuric cloud decks traveling sixty times faster than the surface below, trapping crushing heat and pressure.',
    accent: '#ebb974',
    accentGlow: 'rgba(235, 185, 116, 0.36)',
    layout: 'right',
    sceneRadius: 1.9,
    axialTilt: 177.4,
    rotationSpeed: -0.09,
    stagePosition: [18, -3, -54],
    planetOffsetX: -2.45,
    cameraDistance: 7.0,
    cameraElevation: 0.4,
    distanceAU: 0.72,
    metrics: [
      { label: 'Mean Distance', value: 108.2, decimals: 1, unit: 'M km' },
      { label: 'Diameter', value: 12104, decimals: 0, unit: 'km' },
      { label: 'Surface Gravity', value: 8.87, decimals: 2, unit: 'm/s²' },
      { label: 'Surface Temp', value: 464, decimals: 0, unit: '°C' },
    ],
    specs: {
      diameterKm: 12104,
      earthDiameterRatio: 0.95,
      massKg: '4.87 × 10²⁴ kg',
      gravityMs2: 8.87,
      escapeVelocityKms: 10.36,
      orbitalPeriod: '224.7 Earth days',
      orbitalVelocityKms: 35.02,
      dayLength: '243 Earth days (retrograde)',
      meanTempC: 464,
      tempRangeC: '+462 °C uniform',
      moonsCount: 0,
      notableMoons: ['None'],
      distanceMillionKm: 108.2,
      discoveryNote: 'Brightest planetary beacon in Earth’s night sky after the Moon.',
      missionHighlight: 'VERITAS and EnVision missions will unveil radar topography and active volcanism beneath the clouds.',
    },
    atmosphere: [
      { gas: 'Carbon Dioxide', formula: 'CO₂', percentage: 96.5, color: '#e8a85a' },
      { gas: 'Nitrogen', formula: 'N₂', percentage: 3.4, color: '#8ab4d6' },
      { gas: 'Sulfur Dioxide', formula: 'SO₂', percentage: 0.1, color: '#f3e19c' },
    ],
    features: ['92× Earth Surface Pressure', 'Retrograde Axial Rotation', 'Maxwell Montes Highland'],
  },
  {
    id: 'earth',
    index: '03',
    code: 'EAR',
    name: 'Earth',
    classification: 'TERRESTRIAL · BIOSPHERE',
    tagline: 'Oceanic balance suspended inside a sapphire atmosphere.',
    description:
      'Shielded by a dipolar magnetic field and hydrated by liquid oceans, Earth sustains dynamic plate tectonics, swirling weather systems, and the only confirmed biosphere in the cosmos.',
    accent: '#5caeff',
    accentGlow: 'rgba(92, 174, 255, 0.38)',
    layout: 'left',
    sceneRadius: 2.02,
    axialTilt: 23.44,
    rotationSpeed: 0.24,
    stagePosition: [-16, 4, -88],
    planetOffsetX: 2.55,
    cameraDistance: 7.2,
    cameraElevation: 0.55,
    distanceAU: 1.0,
    metrics: [
      { label: 'Mean Distance', value: 149.6, decimals: 1, unit: 'M km' },
      { label: 'Diameter', value: 12742, decimals: 0, unit: 'km' },
      { label: 'Axial Tilt', value: 23.4, decimals: 1, unit: 'deg' },
      { label: 'Surface Temp', value: 15, decimals: 0, unit: '°C' },
    ],
    specs: {
      diameterKm: 12742,
      earthDiameterRatio: 1.0,
      massKg: '5.97 × 10²⁴ kg',
      gravityMs2: 9.81,
      escapeVelocityKms: 11.19,
      orbitalPeriod: '365.25 days',
      orbitalVelocityKms: 29.78,
      dayLength: '23h 56m 4s',
      meanTempC: 15,
      tempRangeC: '−89 °C to +57 °C',
      moonsCount: 1,
      notableMoons: ['Luna (The Moon)'],
      distanceMillionKm: 149.6,
      discoveryNote: 'Reference datum for astronomical units (1.00 AU) and planetary habitability.',
      missionHighlight: 'Continuous fleet of Earth-observing satellites tracks ocean salinity, ice sheets, and climate flux.',
    },
    atmosphere: [
      { gas: 'Nitrogen', formula: 'N₂', percentage: 78.1, color: '#5fa8ff' },
      { gas: 'Oxygen', formula: 'O₂', percentage: 20.9, color: '#6ee7d2' },
      { gas: 'Argon / Trace', formula: 'Ar', percentage: 1.0, color: '#9eb3d6' },
    ],
    features: ['71% Liquid Ocean Coverage', 'Protective Magnetosphere', 'Stabilizing Lunar Companion'],
    hasClouds: true,
    hasMoon: true,
  },
  {
    id: 'mars',
    index: '04',
    code: 'MAR',
    name: 'Mars',
    classification: 'TERRESTRIAL · ARID FRONTIER',
    tagline: 'Iron-dusted canyons carved by forgotten rivers.',
    description:
      'A cold desert world defined by colossal shield volcanoes and sweeping canyon scars. Ancient deltas preserve chemical clues that liquid water once flowed freely across its crimson valleys.',
    accent: '#e36f4d',
    accentGlow: 'rgba(227, 111, 77, 0.36)',
    layout: 'right',
    sceneRadius: 1.72,
    axialTilt: 25.19,
    rotationSpeed: 0.22,
    stagePosition: [14, -2, -122],
    planetOffsetX: -2.4,
    cameraDistance: 6.6,
    cameraElevation: 0.45,
    distanceAU: 1.52,
    metrics: [
      { label: 'Mean Distance', value: 227.9, decimals: 1, unit: 'M km' },
      { label: 'Diameter', value: 6779, decimals: 0, unit: 'km' },
      { label: 'Surface Gravity', value: 3.72, decimals: 2, unit: 'm/s²' },
      { label: 'Mean Temp', value: -65, decimals: 0, unit: '°C' },
    ],
    specs: {
      diameterKm: 6779,
      earthDiameterRatio: 0.53,
      massKg: '6.42 × 10²³ kg',
      gravityMs2: 3.72,
      escapeVelocityKms: 5.03,
      orbitalPeriod: '687 Earth days',
      orbitalVelocityKms: 24.07,
      dayLength: '24h 37m',
      meanTempC: -65,
      tempRangeC: '−143 °C to +20 °C',
      moonsCount: 2,
      notableMoons: ['Phobos', 'Deimos'],
      distanceMillionKm: 227.9,
      discoveryNote: 'First planet mapped extensively from both orbit and rolling surface laboratories.',
      missionHighlight: 'Perseverance caches ancient Jezero Crater sediment cores for future Mars Sample Return.',
    },
    atmosphere: [
      { gas: 'Carbon Dioxide', formula: 'CO₂', percentage: 95.3, color: '#e07250' },
      { gas: 'Nitrogen', formula: 'N₂', percentage: 2.6, color: '#a8b7c9' },
      { gas: 'Argon / Trace', formula: 'Ar', percentage: 2.1, color: '#d8b494' },
    ],
    features: ['Olympus Mons (21.9 km)', 'Valles Marineris Rift', 'Seasonal CO₂ Polar Caps'],
  },
  {
    id: 'jupiter',
    index: '05',
    code: 'JUP',
    name: 'Jupiter',
    classification: 'GAS GIANT · SOVEREIGN',
    tagline: 'Colossal bands of ammonia storms steering the solar architecture.',
    description:
      'Containing more than twice the mass of all other planets combined, Jupiter rotates in under ten hours, sculpting turbulent zonal jets and the centuries-old Great Red Spot anticyclone.',
    accent: '#dfa26e',
    accentGlow: 'rgba(223, 162, 110, 0.36)',
    layout: 'left',
    sceneRadius: 2.65,
    axialTilt: 3.13,
    rotationSpeed: 0.42,
    stagePosition: [-18, 2, -162],
    planetOffsetX: 2.8,
    cameraDistance: 9.0,
    cameraElevation: 0.38,
    distanceAU: 5.2,
    metrics: [
      { label: 'Mean Distance', value: 778.5, decimals: 1, unit: 'M km' },
      { label: 'Diameter', value: 139820, decimals: 0, unit: 'km' },
      { label: 'Day Length', value: 9.9, decimals: 1, unit: 'hrs' },
      { label: 'Known Moons', value: 95, decimals: 0, unit: 'moons' },
    ],
    specs: {
      diameterKm: 139820,
      earthDiameterRatio: 10.97,
      massKg: '1.90 × 10²⁷ kg',
      gravityMs2: 24.79,
      escapeVelocityKms: 59.5,
      orbitalPeriod: '11.86 Earth years',
      orbitalVelocityKms: 13.07,
      dayLength: '9h 55m',
      meanTempC: -110,
      tempRangeC: '−145 °C cloud tops',
      moonsCount: 95,
      notableMoons: ['Io', 'Europa', 'Ganymede', 'Callisto'],
      distanceMillionKm: 778.5,
      discoveryNote: 'Galileo’s 1610 discovery of its four largest moons transformed celestial mechanics.',
      missionHighlight: 'Europa Clipper and JUICE probe subsurface saltwater oceans orbiting the giant.',
    },
    atmosphere: [
      { gas: 'Hydrogen', formula: 'H₂', percentage: 89.8, color: '#e1a978' },
      { gas: 'Helium', formula: 'He', percentage: 10.2, color: '#f0d7b5' },
    ],
    features: ['Great Red Spot Anticyclone', 'Liquid Metallic Hydrogen Mantle', 'Fastest Planetary Spin'],
  },
  {
    id: 'saturn',
    index: '06',
    code: 'SAT',
    name: 'Saturn',
    classification: 'GAS GIANT · RINGED ICON',
    tagline: 'Razor-thin arcs of crystalline water ice spanning 282,000 kilometers.',
    description:
      'Lower in average density than liquid water, Saturn balances delicate champagne cloud belts against the solar system’s grandest ring architecture, carved by gravitational resonances and shepherd moons.',
    accent: '#ead19c',
    accentGlow: 'rgba(234, 209, 156, 0.36)',
    layout: 'right',
    sceneRadius: 2.28,
    axialTilt: 26.73,
    rotationSpeed: 0.36,
    stagePosition: [18, -1, -206],
    planetOffsetX: -2.4,
    cameraDistance: 10.2,
    cameraElevation: 1.85,
    distanceAU: 9.58,
    metrics: [
      { label: 'Mean Distance', value: 1434, decimals: 0, unit: 'M km' },
      { label: 'Diameter', value: 116460, decimals: 0, unit: 'km' },
      { label: 'Ring Span', value: 282, decimals: 0, unit: 'k km' },
      { label: 'Known Moons', value: 146, decimals: 0, unit: 'moons' },
    ],
    specs: {
      diameterKm: 116460,
      earthDiameterRatio: 9.14,
      massKg: '5.68 × 10²⁶ kg',
      gravityMs2: 10.44,
      escapeVelocityKms: 35.5,
      orbitalPeriod: '29.45 Earth years',
      orbitalVelocityKms: 9.68,
      dayLength: '10h 33m',
      meanTempC: -140,
      tempRangeC: '−178 °C cloud tops',
      moonsCount: 146,
      notableMoons: ['Titan', 'Enceladus', 'Rhea', 'Iapetus'],
      distanceMillionKm: 1434,
      discoveryNote: 'Christiaan Huygens correctly resolved its tilted ring disk in 1659.',
      missionHighlight: 'Dragonfly rotorcraft targets Titan’s dense atmosphere and hydrocarbon dune fields.',
    },
    atmosphere: [
      { gas: 'Hydrogen', formula: 'H₂', percentage: 96.3, color: '#ecd5a4' },
      { gas: 'Helium', formula: 'He', percentage: 3.25, color: '#c9b58b' },
      { gas: 'Methane / Ammonia', formula: 'CH₄', percentage: 0.45, color: '#8f9fb5' },
    ],
    features: ['Cassini & Encke Ring Gaps', 'Hexagonal North Polar Jet', 'Ocean Moon Enceladus'],
    hasRings: true,
  },
  {
    id: 'neptune',
    index: '07',
    code: 'NEP',
    name: 'Neptune',
    classification: 'ICE GIANT · OUTERMOST',
    tagline: 'Supersonic methane winds sweeping across deep cobalt twilight.',
    description:
      'Thirty times farther from the Sun than Earth, Neptune was the first world located through pure mathematics before observation. Internal heat fuels ferocious jet streams exceeding 2,100 km/h.',
    accent: '#4f86ff',
    accentGlow: 'rgba(79, 134, 255, 0.4)',
    layout: 'left',
    sceneRadius: 2.08,
    axialTilt: 28.32,
    rotationSpeed: 0.28,
    stagePosition: [-14, 3, -252],
    planetOffsetX: 2.45,
    cameraDistance: 7.4,
    cameraElevation: 0.5,
    distanceAU: 30.07,
    metrics: [
      { label: 'Mean Distance', value: 4495, decimals: 0, unit: 'M km' },
      { label: 'Diameter', value: 49244, decimals: 0, unit: 'km' },
      { label: 'Peak Winds', value: 2100, decimals: 0, unit: 'km/h' },
      { label: 'Mean Temp', value: -200, decimals: 0, unit: '°C' },
    ],
    specs: {
      diameterKm: 49244,
      earthDiameterRatio: 3.86,
      massKg: '1.02 × 10²⁶ kg',
      gravityMs2: 11.15,
      escapeVelocityKms: 23.5,
      orbitalPeriod: '164.8 Earth years',
      orbitalVelocityKms: 5.43,
      dayLength: '16h 6m',
      meanTempC: -200,
      tempRangeC: '−218 °C upper haze',
      moonsCount: 16,
      notableMoons: ['Triton', 'Proteus', 'Nereid'],
      distanceMillionKm: 4495,
      discoveryNote: 'Predicted mathematically from orbital perturbations in 1846.',
      missionHighlight: 'Voyager 2 remains the sole spacecraft to fly past Neptune and icy retrograde moon Triton.',
    },
    atmosphere: [
      { gas: 'Hydrogen', formula: 'H₂', percentage: 80.0, color: '#4d82ff' },
      { gas: 'Helium', formula: 'He', percentage: 19.0, color: '#79a8ff' },
      { gas: 'Methane Ice', formula: 'CH₄', percentage: 1.0, color: '#b4e4ff' },
    ],
    features: ['Supersonic Methane Cirrus', 'Great Dark Spot Systems', 'Captured Kuiper Moon Triton'],
  },
];

export const MAX_DIAMETER_KM = Math.max(...PLANETS.map((p) => p.specs.diameterKm));
export const MAX_DISTANCE_KM = Math.max(...PLANETS.map((p) => p.specs.distanceMillionKm));
