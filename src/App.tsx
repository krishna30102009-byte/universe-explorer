import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, Move3D } from 'lucide-react';
import { PLANETS, type PlanetData } from './data/planets';
import { SolarScene } from './three/SolarScene';
import { OpeningSequence } from './components/OpeningSequence';
import { Navbar } from './components/Navbar';
import { OrbitalRail } from './components/OrbitalRail';
import { PlanetSection } from './components/PlanetSection';
import { TelemetryDrawer } from './components/TelemetryDrawer';
import { AtlasComparison } from './components/AtlasComparison';

const EASE = [0.22, 1, 0.36, 1] as const;

export function App() {
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SolarScene | null>(null);

  const [loading, setLoading] = useState(true);
  const [entered, setEntered] = useState(false);
  const [loadProgress, setLoadProgress] = useState(4);
  const [loadLabel, setLoadLabel] = useState('Initializing WebGL renderer');

  const [activePlanetIndex, setActivePlanetIndex] = useState(-1);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [distanceAU, setDistanceAU] = useState(0.39);
  const [camZ, setCamZ] = useState(0);

  const [motionPlaying, setMotionPlaying] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const [inspectedPlanet, setInspectedPlanet] = useState<PlanetData | null>(null);

  // Sync dynamic CSS accent color smoothly as the user travels between worlds
  useEffect(() => {
    const active = activePlanetIndex >= 0 ? PLANETS[activePlanetIndex] : null;
    const root = document.documentElement;
    root.style.setProperty('--accent', active ? active.accent : '#7daeff');
    root.style.setProperty(
      '--accent-glow',
      active ? active.accentGlow : 'rgba(125, 174, 255, 0.35)'
    );
  }, [activePlanetIndex]);

  // Mount decoupled Three.js solar engine
  useEffect(() => {
    if (!canvasHostRef.current) return;

    const engine = new SolarScene(canvasHostRef.current, {
      onLoadProgress: (progress, label) => {
        setLoadProgress(progress);
        setLoadLabel(label);
      },
      onReady: () => {
        // Brief cinematic settle so the final 100% bar reads cleanly before dissolve
        window.setTimeout(() => setLoading(false), 360);
      },
      onTelemetry: ({ activeIndex, scrollProgress: sp, distanceAU: au, camZ: z }) => {
        setActivePlanetIndex(activeIndex);
        setScrollProgress(sp);
        setDistanceAU(au);
        setCamZ(z);
      },
    });
    sceneRef.current = engine;

    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const norm = window.scrollY / maxScroll;
      engine.setScrollProgress(norm);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      engine.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setMotionPlaying(motionPlaying);
  }, [motionPlaying]);

  const scrollToElement = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  const handleJumpToPlanet = useCallback(
    (index: number) => {
      const planet = PLANETS[index];
      if (!planet) return;
      scrollToElement(`planet-${planet.id}`);
    },
    [scrollToElement]
  );

  const handleJumpTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpAtlas = useCallback(() => {
    const el = document.getElementById('atlas-comparison');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Keyboard navigation shortcuts (1-7, ArrowDown, ArrowUp)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (inspectedPlanet) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key >= '1' && e.key <= '7') {
        handleJumpToPlanet(Number(e.key) - 1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (activePlanetIndex < PLANETS.length - 1) {
          handleJumpToPlanet(activePlanetIndex + 1);
        } else {
          handleJumpAtlas();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (activePlanetIndex <= 0) {
          handleJumpTop();
        } else {
          handleJumpToPlanet(activePlanetIndex - 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePlanetIndex, inspectedPlanet, handleJumpAtlas, handleJumpToPlanet, handleJumpTop]);

  const activePlanet = activePlanetIndex >= 0 ? PLANETS[activePlanetIndex] : null;
  const inAtlas = scrollProgress >= 0.945;

  return (
    <>
      <OpeningSequence
        ready={!loading}
        entered={entered}
        progress={loadProgress}
        label={loadLabel}
        onEntered={() => setEntered(true)}
      />

      {/* Full-viewport persistent 3D universe */}
      <div ref={canvasHostRef} className="space-canvas-wrap" />
      <div className="viewport-vignette" />
      <div className="viewport-noise" />

      {/* Persistent Chrome */}
      <Navbar
        activePlanetIndex={inAtlas ? -1 : activePlanetIndex}
        motionPlaying={motionPlaying}
        focusMode={focusMode}
        onJumpToPlanet={handleJumpToPlanet}
        onJumpTop={handleJumpTop}
        onJumpAtlas={handleJumpAtlas}
        onToggleMotion={() => setMotionPlaying((prev) => !prev)}
        onToggleFocus={() => setFocusMode((prev) => !prev)}
      />

      <OrbitalRail
        activePlanetIndex={inAtlas ? -1 : activePlanetIndex}
        scrollProgress={scrollProgress}
        focusMode={focusMode || inAtlas}
        onJumpToPlanet={handleJumpToPlanet}
      />

      <div className={`telemetry-bar ${focusMode || inAtlas ? 'focus-hidden' : ''}`}>
        <span>
          SECTOR{' '}
          <span className="telemetry-accent">
            {activePlanet ? `${activePlanet.index} · ${activePlanet.code}` : '00 · VISTA'}
          </span>
        </span>
        <span className="telemetry-sep" />
        <span>
          DIST <span className="telemetry-accent">{distanceAU.toFixed(2)} AU</span>
        </span>
        <span className="telemetry-sep" />
        <span>
          Z-DEPTH <span className="telemetry-accent">{camZ.toFixed(1)}</span>
        </span>
      </div>

      <div className={`orbit-hint ${focusMode || inAtlas ? 'focus-hidden' : ''}`}>
        <Move3D size={13} />
        <span>Drag space to rotate planet</span>
      </div>

      {/* Scrollable Editorial Narrative */}
      <main className="scroll-track">
        {/* Hero Arrival Vista */}
        <section className="hero-section" aria-label="Introduction">
          <div className={`hero-content interactive ${focusMode ? 'focus-hidden' : ''}`}>
            <motion.div
              className="hero-eyebrow"
              initial={{ opacity: 0, x: -16 }}
              animate={entered ? { opacity: 1, x: 0 } : { opacity: 0, x: -16 }}
              transition={{ duration: 0.75, delay: 0.12, ease: EASE }}
            >
              <span className="eyebrow-line" />
              <span>Interactive WebGL Expedition · 07 Planets</span>
            </motion.div>

            <motion.h1
              className="hero-title"
              initial={{ opacity: 0, y: 28 }}
              animate={entered ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
              transition={{ duration: 0.9, delay: 0.22, ease: EASE }}
            >
              Seven Worlds.
              <span className="subtle">One Orbit.</span>
            </motion.h1>

            <motion.p
              className="hero-copy"
              initial={{ opacity: 0, y: 20 }}
              animate={entered ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.8, delay: 0.36, ease: EASE }}
            >
              Scroll through a real-time 3D passage from sun-scorched Mercury to the supersonic
              cobalt twilight of Neptune — featuring procedural planetary surfaces, custom
              atmospheric shaders, and shadowed rings.
            </motion.p>

            <motion.div
              className="hero-actions"
              initial={{ opacity: 0, y: 18 }}
              animate={entered ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
              transition={{ duration: 0.75, delay: 0.5, ease: EASE }}
            >
              <button className="btn-primary" onClick={() => handleJumpToPlanet(0)}>
                <span>Begin Descent</span>
                <ArrowDown size={15} />
              </button>
              <button className="btn-ghost" onClick={handleJumpAtlas}>
                Compare All Worlds
              </button>
            </motion.div>
          </div>

          <motion.div
            className="hero-scroll-cue"
            initial={{ opacity: 0 }}
            animate={entered ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: 0.9, delay: 0.75 }}
          >
            <span>Scroll to explore</span>
            <motion.div
              className="scroll-stem"
              animate={{ scaleY: [0.4, 1, 0.4], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: 'top' }}
            />
          </motion.div>
        </section>

        {/* The 7 Requested Planets */}
        {PLANETS.map((planet, idx) => (
          <PlanetSection
            key={planet.id}
            planet={planet}
            nextLabel={idx < PLANETS.length - 1 ? `Next: ${PLANETS[idx + 1].name}` : 'System Scale'}
            focusMode={focusMode}
            onInspect={setInspectedPlanet}
            onNext={() =>
              idx < PLANETS.length - 1 ? handleJumpToPlanet(idx + 1) : handleJumpAtlas()
            }
          />
        ))}

        {/* Comparative Atlas Epilogue */}
        <AtlasComparison onSelectPlanet={handleJumpToPlanet} onJumpTop={handleJumpTop} />
      </main>

      {/* Spring Slide-Over Telemetry Drawer */}
      <TelemetryDrawer planet={inspectedPlanet} onClose={() => setInspectedPlanet(null)} />
    </>
  );
}

export default App;
