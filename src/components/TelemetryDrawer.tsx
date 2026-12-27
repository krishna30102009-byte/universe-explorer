import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Compass, Orbit, Sparkles, X } from 'lucide-react';
import type { PlanetData } from '../data/planets';

interface TelemetryDrawerProps {
  planet: PlanetData | null;
  onClose: () => void;
}

export function TelemetryDrawer({ planet, onClose }: TelemetryDrawerProps) {
  useEffect(() => {
    if (!planet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [planet, onClose]);

  const visualTilt = planet ? (planet.axialTilt > 90 ? 180 - planet.axialTilt : planet.axialTilt) : 0;

  return (
    <AnimatePresence>
      {planet && (
        <>
          <motion.div
            className="drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.aside
            className="drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            aria-label={`${planet.name} telemetry inspector`}
          >
            <div className="drawer-head">
              <div>
                <div
                  className="planet-meta"
                  style={{ marginBottom: '0.45rem', color: planet.accent }}
                >
                  <span>{planet.index} / 07</span>
                  <span className="planet-divider" style={{ background: planet.accent }} />
                  <span>TELEMETRY</span>
                </div>
                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '2.35rem',
                    fontWeight: 500,
                    letterSpacing: '-0.03em',
                    lineHeight: 1.02,
                  }}
                >
                  {planet.name}
                </h2>
              </div>
              <button className="drawer-close" onClick={onClose} aria-label="Close telemetry drawer">
                <X size={18} />
              </button>
            </div>

            <div className="drawer-section">
              <div className="drawer-section-title">Physical &amp; Orbital Parameters</div>
              <div className="drawer-specs-grid">
                <div className="drawer-spec">
                  <div className="drawer-spec-k">Mass</div>
                  <div className="drawer-spec-v">{planet.specs.massKg}</div>
                </div>
                <div className="drawer-spec">
                  <div className="drawer-spec-k">Equatorial Diameter</div>
                  <div className="drawer-spec-v">
                    {planet.specs.diameterKm.toLocaleString()} km ({planet.specs.earthDiameterRatio}× ⊕)
                  </div>
                </div>
                <div className="drawer-spec">
                  <div className="drawer-spec-k">Surface Gravity</div>
                  <div className="drawer-spec-v">{planet.specs.gravityMs2} m/s²</div>
                </div>
                <div className="drawer-spec">
                  <div className="drawer-spec-k">Escape Velocity</div>
                  <div className="drawer-spec-v">{planet.specs.escapeVelocityKms} km/s</div>
                </div>
                <div className="drawer-spec">
                  <div className="drawer-spec-k">Orbital Velocity</div>
                  <div className="drawer-spec-v">{planet.specs.orbitalVelocityKms} km/s</div>
                </div>
                <div className="drawer-spec">
                  <div className="drawer-spec-k">Solar Distance</div>
                  <div className="drawer-spec-v">{planet.distanceAU.toFixed(2)} AU</div>
                </div>
                <div className="drawer-spec">
                  <div className="drawer-spec-k">Orbital Period</div>
                  <div className="drawer-spec-v">{planet.specs.orbitalPeriod}</div>
                </div>
                <div className="drawer-spec">
                  <div className="drawer-spec-k">Sidereal Day</div>
                  <div className="drawer-spec-v">{planet.specs.dayLength}</div>
                </div>
                <div className="drawer-spec">
                  <div className="drawer-spec-k">Thermal Range</div>
                  <div className="drawer-spec-v">{planet.specs.tempRangeC}</div>
                </div>
                <div className="drawer-spec">
                  <div className="drawer-spec-k">Natural Satellites</div>
                  <div className="drawer-spec-v">{planet.specs.moonsCount} confirmed</div>
                </div>
              </div>
            </div>

            <div className="drawer-section">
              <div className="drawer-section-title">
                <Orbit size={12} style={{ verticalAlign: '-2px', marginRight: '6px' }} />
                Axial Obliquity
              </div>
              <div className="tilt-card">
                <div className="tilt-visual">
                  <div className="tilt-ref-axis" />
                  <motion.div
                    className="tilt-planet-wrap"
                    initial={{ rotate: 0 }}
                    animate={{ rotate: visualTilt }}
                    transition={{ type: 'spring', stiffness: 120, damping: 16, delay: 0.12 }}
                  >
                    <div
                      className="tilt-planet-sphere"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, ${planet.accent}, #111829 75%)`,
                      }}
                    />
                    <div
                      className="tilt-planet-axis"
                      style={{ background: planet.accent, boxShadow: `0 0 8px ${planet.accent}` }}
                    />
                  </motion.div>
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.45rem',
                      fontWeight: 500,
                      marginBottom: '0.2rem',
                    }}
                  >
                    {planet.axialTilt}°
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {planet.axialTilt > 90
                      ? 'Retrograde rotation — tilts nearly inverted relative to its orbital plane.'
                      : 'Axial tilt measured relative to the perpendicular of the planetary orbit.'}
                  </div>
                </div>
              </div>
            </div>

            <div className="drawer-section">
              <div className="drawer-section-title">Atmospheric Composition</div>
              <div className="atmo-bar">
                {planet.atmosphere.map((c) => (
                  <motion.div
                    key={c.gas}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      width: `${Math.max(c.percentage, 1.5)}%`,
                      background: c.color,
                      transformOrigin: 'left',
                    }}
                  />
                ))}
              </div>
              <div className="atmo-list">
                {planet.atmosphere.map((c) => (
                  <div key={c.gas} className="atmo-item">
                    <span className="atmo-left">
                      <span className="atmo-swatch" style={{ background: c.color }} />
                      <span>
                        {c.gas}{' '}
                        <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
                          {c.formula}
                        </span>
                      </span>
                    </span>
                    <span className="atmo-pct">{c.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="drawer-section">
              <div className="drawer-section-title">
                <Sparkles size={12} style={{ verticalAlign: '-2px', marginRight: '6px' }} />
                Notable Satellites
              </div>
              <div className="planet-tags" style={{ marginBottom: 0 }}>
                {planet.specs.notableMoons.map((m) => (
                  <span key={m} className="feature-tag">
                    {m}
                  </span>
                ))}
              </div>
            </div>

            <div className="drawer-section" style={{ marginBottom: 0 }}>
              <div className="drawer-section-title">
                <Compass size={12} style={{ verticalAlign: '-2px', marginRight: '6px' }} />
                Mission Brief &amp; Discovery
              </div>
              <div className="mission-note">
                <p style={{ marginBottom: '0.6rem', color: 'var(--text-primary)' }}>
                  {planet.specs.discoveryNote}
                </p>
                <p>{planet.specs.missionHighlight}</p>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
