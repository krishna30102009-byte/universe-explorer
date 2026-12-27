import { AnimatePresence, motion } from 'framer-motion';
import { PLANETS } from '../data/planets';

interface OpeningSequenceProps {
  visible: boolean;
  progress: number;
  label: string;
}

const ORBIT_RADII = [26, 36, 46, 56, 68, 82, 96];
const ORBIT_DURATIONS = [3.6, 5.2, 6.8, 8.6, 11.2, 13.8, 16.5];
const ORBIT_SIZES = [3.5, 4.5, 5, 4, 7.5, 6.5, 5.5];

export function OpeningSequence({ visible, progress, label }: OpeningSequenceProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="opening-overlay"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.08, filter: 'blur(10px)' }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="opening-nebula" aria-hidden="true" />

          <div className="opening-orrery" aria-hidden="true">
            <motion.div
              className="opening-sun"
              animate={{ scale: [1, 1.14, 1], opacity: [0.88, 1, 0.88] }}
              transition={{ duration: 2.6, ease: 'easeInOut', repeat: Infinity }}
            />

            {PLANETS.map((planet, idx) => {
              const r = ORBIT_RADII[idx] ?? 28 + idx * 11;
              const size = ORBIT_SIZES[idx] ?? 4.5;
              const duration = ORBIT_DURATIONS[idx] ?? 4 + idx * 2;
              const startAngle = idx * 52;
              return (
                <div
                  key={planet.id}
                  className="opening-orbit-ring"
                  style={{ width: r * 2, height: r * 2 }}
                >
                  <motion.div
                    className="opening-orbit-arm"
                    initial={{ rotate: startAngle }}
                    animate={{ rotate: startAngle + 360 }}
                    transition={{ duration, ease: 'linear', repeat: Infinity }}
                  >
                    <span
                      className="opening-planet-dot"
                      style={{
                        width: size,
                        height: size,
                        backgroundColor: planet.accent,
                        boxShadow: `0 0 ${size * 2.6}px ${planet.accent}`,
                      }}
                    />
                  </motion.div>
                </div>
              );
            })}
          </div>

          <motion.h1
            className="opening-title"
            initial={{ opacity: 0, y: 14, letterSpacing: '0.48em' }}
            animate={{ opacity: 1, y: 0, letterSpacing: '0.34em' }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          >
            Orbita VII
          </motion.h1>

          <motion.p
            className="opening-subtitle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.16, duration: 0.55 }}
          >
            {label || 'Aligning seven planetary orbits'}
          </motion.p>

          <div className="opening-bar">
            <motion.div
              className="opening-bar-fill"
              initial={{ width: '0%' }}
              animate={{ width: `${Math.max(4, progress)}%` }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
            />
          </div>

          <div className="opening-meta">
            <span>{Math.min(100, Math.round(progress))}%</span>
            <span className="opening-meta-sep">·</span>
            <span>7 WORLDS</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
