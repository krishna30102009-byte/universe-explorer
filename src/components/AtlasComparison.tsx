import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { MAX_DIAMETER_KM, MAX_DISTANCE_KM, PLANETS, type PlanetData } from '../data/planets';

type CompareMode = 'diameter' | 'distance' | 'gravity' | 'velocity';

interface AtlasComparisonProps {
  onSelectPlanet: (index: number) => void;
  onJumpTop: () => void;
}

const MODES: Array<{ id: CompareMode; label: string }> = [
  { id: 'diameter', label: 'Diameter' },
  { id: 'distance', label: 'Distance' },
  { id: 'gravity', label: 'Gravity' },
  { id: 'velocity', label: 'Orbit Speed' },
];

const MAX_GRAVITY = Math.max(...PLANETS.map((p) => p.specs.gravityMs2));
const MAX_VELOCITY = Math.max(...PLANETS.map((p) => p.specs.orbitalVelocityKms));

function getMetric(planet: PlanetData, mode: CompareMode) {
  switch (mode) {
    case 'diameter':
      return {
        ratio: planet.specs.diameterKm / MAX_DIAMETER_KM,
        label: `${planet.specs.diameterKm.toLocaleString()} km`,
      };
    case 'distance':
      return {
        ratio: planet.specs.distanceMillionKm / MAX_DISTANCE_KM,
        label: `${planet.distanceAU.toFixed(2)} AU`,
      };
    case 'gravity':
      return {
        ratio: planet.specs.gravityMs2 / MAX_GRAVITY,
        label: `${planet.specs.gravityMs2.toFixed(2)} m/s²`,
      };
    case 'velocity':
      return {
        ratio: planet.specs.orbitalVelocityKms / MAX_VELOCITY,
        label: `${planet.specs.orbitalVelocityKms.toFixed(2)} km/s`,
      };
  }
}

export function AtlasComparison({ onSelectPlanet, onJumpTop }: AtlasComparisonProps) {
  const [mode, setMode] = useState<CompareMode>('diameter');

  return (
    <section id="atlas-comparison" className="atlas-section interactive" aria-label="Comparative Planetary Atlas">
      <div style={{ width: 'min(1180px, 100%)', margin: '0 auto' }}>
        <motion.div
          className="atlas-header"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <div>
            <div className="hero-eyebrow" style={{ marginBottom: '0.8rem' }}>
              <span className="eyebrow-line" />
              <span>Comparative Telemetry · Seven Worlds</span>
            </div>
            <h2 className="atlas-title">Scale Across the System</h2>
          </div>

          <div className="atlas-tabs" role="tablist" aria-label="Comparison metric">
            {MODES.map((m) => (
              <button
                key={m.id}
                role="tab"
                aria-selected={mode === m.id}
                onClick={() => setMode(m.id)}
                className={`atlas-tab ${mode === m.id ? 'active' : ''}`}
              >
                {mode === m.id && (
                  <motion.span
                    layoutId="atlas-active-tab"
                    className="atlas-tab-bg"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span>{m.label}</span>
              </button>
            ))}
          </div>
        </motion.div>

        <div className="atlas-table">
          {PLANETS.map((planet, idx) => {
            const metric = getMetric(planet, mode);
            return (
              <motion.button
                key={planet.id}
                className="atlas-row"
                onClick={() => onSelectPlanet(idx)}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="atlas-row-num">{planet.index}</span>
                <span className="atlas-row-name">
                  <span
                    className="atlas-orb"
                    style={{
                      background: `radial-gradient(circle at 30% 30%, #fff, ${planet.accent} 45%, #111829)`,
                      boxShadow: `0 0 12px ${planet.accentGlow}`,
                    }}
                  />
                  {planet.name}
                </span>
                <div className="atlas-bar-track">
                  <motion.div
                    className="atlas-bar-fill"
                    animate={{ width: `${Math.max(metric.ratio * 100, 3)}%` }}
                    transition={{ type: 'spring', stiffness: 180, damping: 26 }}
                    style={{
                      background: `linear-gradient(90deg, ${planet.accent}66, ${planet.accent})`,
                      boxShadow: `0 0 14px ${planet.accentGlow}`,
                    }}
                  />
                </div>
                <span className="atlas-row-val">{metric.label}</span>
                <span className="atlas-row-jump">
                  Visit <ArrowUpRight size={12} style={{ verticalAlign: '-2px' }} />
                </span>
              </motion.button>
            );
          })}
        </div>

        <footer className="site-footer">
          <span>HELIOS VII · Procedural WebGL Planetary Atlas</span>
          <span>Keys: ↑ ↓ navigate · 1–7 jump · Drag space to orbit</span>
          <button
            onClick={onJumpTop}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.68rem',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            Back to Launch ↑
          </button>
        </footer>
      </div>
    </section>
  );
}
