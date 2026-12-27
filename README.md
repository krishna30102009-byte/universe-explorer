# HELIOS VII — Interactive 3D Planetary Atlas

A cinematic, scroll-driven 3D web experience exploring **Mercury, Venus, Earth, Mars, Jupiter, Saturn, and Neptune**. Built with React, TypeScript, Vite, Three.js, custom GLSL shaders, procedural 3D-noise planetary textures, and Framer Motion.

## Features

- **Real-Time 3D Corridor & Smooth Camera Navigation**: Scroll smoothly along a choreographed 3D path from the Hero Vista through all seven planets to the comparative Atlas section, powered by frame-rate-independent damping and quintic easing.
- **Seamless Procedural Textures (Zero UV Seams)**: Every planet surface is synthesized at startup in `CanvasTexture` using seeded 3D fBm value noise sampled on the unit sphere:
  - **Mercury**: Cratered silicate crust with bump mapping and bright ejecta rims.
  - **Venus**: Swirling golden-amber sulfuric cloud bands with retrograde spin.
  - **Earth**: Continents, ocean specular/roughness contrast, polar ice caps, dynamic cloud layer, terminator-masked night city lights, and an orbiting Moon.
  - **Mars**: Rust-terracotta terrain, canyon scar echoing Valles Marineris, and seasonal polar ice caps.
  - **Jupiter**: Turbulent zonal belts/zones, festoons, and the Great Red Spot vortex.
  - **Saturn**: Banded champagne cloud deck and multi-gap procedural rings (C, B, Cassini Division, A, Encke Gap, F).
  - **Neptune**: Deep cobalt atmosphere with high-altitude white methane cirrus streaks and a Great Dark Spot system.
- **Custom GLSL Shaders**:
  - Physically inspired atmospheric Fresnel rim glow and outer scattering halos.
  - Earth night-side city lights masked by dot product with the solar direction.
  - Analytic ray-sphere planet shadow casting across Saturn’s rings.
  - Twinkling multi-temperature starfield and distant Sun corona beacon.
- **Opening & Staggered Arrival Transitions**: Animated orbital boot overlay with synthesis progress bar, camera warp-in glide, clipped display title reveals, dynamic per-planet `--accent` color morphing, and tabular count-up telemetry metrics.
- **Interactive Controls & Deep Telemetry**:
  - **Drag-to-Orbit**: Click and drag in open space to spin the focused planet with inertia.
  - **Navbar & Orbital Rail**: Quick jump pills (`MER`–`NEP`), `Atlas` compare shortcut, `Orbit` play/pause toggle, and `Clean` focus mode (hides HUD overlays to view pure 3D worlds).
  - **Telemetry Inspector Drawer**: Slide-over sheet featuring physical/orbital parameters, animated axial obliquity diagram, atmospheric gas composition bar, notable satellites, and mission highlights.
  - **Comparative Atlas**: Interactive scale chart switching between *Diameter*, *Distance*, *Gravity*, and *Orbit Speed* with spring-animated bars and click-to-visit navigation.
- **Accessibility & Responsive Design**: Respects `prefers-reduced-motion` and adapts layouts cleanly across desktop, tablet, and mobile viewports.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `↓` / `↑` | Navigate to next / previous planet section |
| `1` – `7` | Jump directly to Mercury (`1`) through Neptune (`7`) |
| `Esc` | Close the Telemetry Inspector Drawer |

## Tech Stack

- **Framework**: React 19 + TypeScript 5.7
- **Build Tool**: Vite 6
- **3D Rendering**: Three.js (`three`) + custom GLSL shaders
- **Motion & Transitions**: Framer Motion (`framer-motion`)
- **Icons**: Lucide React (`lucide-react`)
- **Typography**: Space Grotesk, Inter, JetBrains Mono (Google Fonts)

## Project Structure

```text
universe_explorer/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── styles/
    │   └── global.css
    ├── data/
    │   └── planets.ts               # Scientific metrics, stage layout & telemetry
    ├── three/
    │   ├── proceduralTextures.ts    # Seamless 3D-noise equirectangular texture generator
    │   ├── shaders.ts               # Atmosphere, night lights, Saturn ring shadow & starfield GLSL
    │   └── SolarScene.ts            # Decoupled Three.js scene, camera spline & drag engine
    └── components/
        ├── OpeningSequence.tsx      # Orbital preloader & progress dissolve
        ├── Navbar.tsx               # Floating top bar, planet pills & toggles
        ├── OrbitalRail.tsx          # Right-side scroll progress rail
        ├── PlanetSection.tsx        # Staggered planet info & metric arrivals
        ├── AnimatedCounter.tsx      # Tabular numeral count-up hook/component
        ├── TelemetryDrawer.tsx      # Slide-over deep telemetry & tilt inspector
        └── AtlasComparison.tsx      # Interactive comparative scale bar chart & footer
```

## Getting Started

### Prerequisites

- **Node.js** 18+ (tested on Node 24)
- **npm** 9+

### Installation & Development

```bash
# Navigate to the project directory
cd universe_explorer

# Install dependencies
npm install

# Start the local development server (default: http://localhost:5173)
npm run dev
```

### Production Build

```bash
# Type-check and build optimized production bundles into dist/
npm run build

# Preview the production build locally
npm run preview
```

## Build Notes

- `vite.config.ts` splits `three` and `framer-motion` into dedicated vendor chunks for faster caching and clean initial loads.
- All planetary textures are generated client-side with zero external image assets required.
- Astronomical data covers the seven featured planets (Uranus is intentionally omitted per expedition scope).

## License

MIT — feel free to customize, extend, and deploy.
