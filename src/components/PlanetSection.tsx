import { type CSSProperties, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import type { PlanetData } from '../data/planets';
import { AnimatedCounter } from './AnimatedCounter';

interface PlanetSectionProps {
  planet: PlanetData;
  nextLabel: string;
  focusMode: boolean;
  onInspect: (planet: PlanetData) => void;
  onNext: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

export function PlanetSection({
  planet,
  nextLabel,
  focusMode,
  onInspect,
  onNext,
}: PlanetSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { amount: 0.38, once: false });

  return (
    <section
      ref={sectionRef}
      id={`planet-${planet.id}`}
      className={`planet-section layout-${planet.layout}`}
      style={
        {
          '--p-accent': planet.accent,
          '--p-glow': planet.accentGlow,
        } as CSSProperties
      }
      aria-label={planet.name}
    >
      <div className={`planet-panel interactive ${focusMode ? 'focus-hidden' : ''}`}>
        <motion.div
          className="planet-meta"
          initial={{ opacity: 0, x: -16 }}
          animate={inView ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
          transition={{ duration: 0.55, ease: EASE }}
        >
          <span className="planet-index">{planet.index} / 07</span>
          <span className="planet-divider" />
          <span>{planet.classification}</span>
        </motion.div>

        <div className="planet-name-mask">
          <motion.h2
            className="planet-name"
            initial={{ y: '105%', opacity: 0.2 }}
            animate={inView ? { y: '0%', opacity: 1 } : { y: '72%', opacity: 0 }}
            transition={{ duration: 0.78, delay: 0.05, ease: EASE }}
          >
            {planet.name}
          </motion.h2>
        </div>

        <motion.p
          className="planet-tagline"
          initial={{ opacity: 0, y: 14 }}
          animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.65, delay: 0.14, ease: EASE }}
        >
          {planet.tagline}
        </motion.p>

        <motion.p
          className="planet-desc"
          initial={{ opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.65, delay: 0.22, ease: EASE }}
        >
          {planet.description}
        </motion.p>

        <div className="metrics-grid">
          {planet.metrics.map((metric, idx) => (
            <motion.div
              key={metric.label}
              className="metric-card"
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={
                inView
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: 14, scale: 0.97 }
              }
              transition={{ duration: 0.55, delay: 0.28 + idx * 0.07, ease: EASE }}
            >
              <div className="metric-label">{metric.label}</div>
              <div className="metric-value">
                <AnimatedCounter
                  value={metric.value}
                  decimals={metric.decimals ?? 0}
                  active={inView}
                  duration={900 + idx * 90}
                />
                <span className="metric-unit">{metric.unit}</span>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          className="planet-tags"
          initial={{ opacity: 0, y: 12 }}
          animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          transition={{ duration: 0.55, delay: 0.5, ease: EASE }}
        >
          {planet.features.map((feat) => (
            <span key={feat} className="feature-tag">
              {feat}
            </span>
          ))}
        </motion.div>

        <motion.div
          className="planet-cta-row"
          initial={{ opacity: 0, y: 12 }}
          animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          transition={{ duration: 0.55, delay: 0.58, ease: EASE }}
        >
          <button className="btn-inspect" onClick={() => onInspect(planet)}>
            <span>Inspect Telemetry</span>
            <ArrowUpRight size={15} />
          </button>
          <button className="btn-next" onClick={onNext}>
            <span>{nextLabel}</span>
            <ArrowDown size={13} />
          </button>
        </motion.div>
      </div>
    </section>
  );
}
