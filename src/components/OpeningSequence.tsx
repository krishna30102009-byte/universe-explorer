import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { PLANETS } from '../data/planets';

interface OpeningSequenceProps {
  ready: boolean;
  entered: boolean;
  progress: number;
  label: string;
  onEntered: () => void;
}

const ORBIT_RADII = [34, 48, 62, 78, 96, 118, 140];
const ORBIT_DURATIONS = [5.4, 7.6, 9.8, 12.2, 15.4, 19.2, 23.0];
const ORBIT_SIZES = [4.5, 6, 6.5, 5.2, 10, 8.5, 7];

export function OpeningSequence({
  ready,
  entered,
  progress,
  label,
  onEntered,
}: OpeningSequenceProps) {
  // 0 = sitting at solar gateway, 1 = warped all the way through into the website
  const [warp, setWarp] = useState(0);
  const warpTargetRef = useRef(0);
  const warpCurrentRef = useRef(0);
  const completedRef = useRef(false);
  const touchYRef = useRef<number | null>(null);

  const triggerComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onEntered();
  }, [onEntered]);

  // Smooth spring/lerp loop driving the scroll-down solar warp
  useEffect(() => {
    if (entered) return;

    let rafId = 0;
    const tick = () => {
      const target = warpTargetRef.current;
      const cur = warpCurrentRef.current;
      const next = cur + (target - cur) * 0.14;
      warpCurrentRef.current = next;
      setWarp(next);

      if (next >= 0.985 && !completedRef.current) {
        setWarp(1);
        triggerComplete();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [entered, triggerComplete]);

  // Lock page scroll behind the gateway & capture wheel / touch / arrow keys once ready
  useEffect(() => {
    if (entered) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const addWarp = (delta: number) => {
      if (!ready || completedRef.current) return;
      warpTargetRef.current = Math.min(1, Math.max(0, warpTargetRef.current + delta));
    };

    const onWheel = (e: WheelEvent) => {
      if (!ready) return;
      e.preventDefault();
      if (e.deltaY !== 0) {
        addWarp(e.deltaY * 0.00145);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchYRef.current = e.touches[0]?.clientY ?? null;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!ready || touchYRef.current === null) return;
      const y = e.touches[0]?.clientY ?? touchYRef.current;
      const dy = touchYRef.current - y;
      touchYRef.current = y;
      if (dy !== 0) {
        addWarp(dy * 0.0032);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!ready) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        warpTargetRef.current = Math.min(1, warpTargetRef.current + 0.36);
        if (e.key === 'Enter') warpTargetRef.current = 1;
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [ready, entered]);

  // Derived GPU-composited warp values
  const easeWarp = warp * warp * (3 - 2 * warp);
  const orreryScale = 1 + easeWarp * 4.4;
  const sunScale = 1 + easeWarp * 6.5;
  const overlayOpacity = Math.max(0, 1 - Math.pow(easeWarp, 1.55));
  const titleLift = -easeWarp * 56;
  const titleOpacity = Math.max(0, 1 - easeWarp * 1.9);

  return (
    <AnimatePresence>
      {!entered && (
        <motion.div
          className="opening-overlay"
          style={{
            opacity: overlayOpacity,
            background: `radial-gradient(circle at 50% 46%, rgba(12, 22, 48, ${0.92 * overlayOpacity}) 0%, rgba(3, 5, 10, ${0.97 * overlayOpacity}) 64%)`,
          }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div
            className="opening-nebula"
            style={{ transform: `scale(${1 + easeWarp * 2.2})`, opacity: Math.max(0, 1 - easeWarp * 0.8) }}
            aria-hidden="true"
          />

          {/* Scroll-driven 3D-tilted Solar Orrery Gateway */}
          <div
            className="opening-orrery"
            style={{
              transform: `perspective(900px) rotateX(${56 - easeWarp * 34}deg) scale(${orreryScale})`,
            }}
            aria-hidden="true"
          >
            <div
              className="opening-sun"
              style={{
                transform: `rotateX(${-56 + easeWarp * 34}deg) scale(${sunScale})`,
              }}
            />

            {PLANETS.map((planet, idx) => {
              const r = ORBIT_RADII[idx] ?? 34 + idx * 18;
              const size = ORBIT_SIZES[idx] ?? 5;
              const duration = ORBIT_DURATIONS[idx] ?? 6 + idx * 2;
              const startAngle = idx * 54 + 18;
              return (
                <div
                  key={planet.id}
                  className="opening-orbit-ring"
                  style={{
                    width: r * 2,
                    height: r * 2,
                    borderColor: `rgba(255, 255, 255, ${0.09 + easeWarp * 0.14})`,
                  }}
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
                        boxShadow: `0 0 ${size * 3}px ${planet.accent}`,
                        transform: `translate(-50%, -50%) rotateX(${-56 + easeWarp * 34}deg)`,
                      }}
                    />
                  </motion.div>
                </div>
              );
            })}
          </div>

          {/* Center Brand & Status */}
          <div
            className="opening-copy"
            style={{
              transform: `translateY(${titleLift}px)`,
              opacity: titleOpacity,
            }}
          >
            <motion.h1
              className="opening-title"
              initial={{ opacity: 0, y: 14, letterSpacing: '0.48em' }}
              animate={{ opacity: 1, y: 0, letterSpacing: '0.34em' }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            >
              Orbita VII
            </motion.h1>

            {!ready ? (
              <>
                <p className="opening-subtitle">{label || 'Aligning seven planetary orbits'}</p>
                <div className="opening-bar">
                  <motion.div
                    className="opening-bar-fill"
                    initial={{ width: '0%' }}
                    animate={{ width: `${Math.max(5, progress)}%` }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                  />
                </div>
                <div className="opening-meta">
                  <span>{Math.min(100, Math.round(progress))}%</span>
                  <span className="opening-meta-sep">·</span>
                  <span>SYNTHESIZING 7 WORLDS</span>
                </div>
              </>
            ) : (
              <motion.div
                className="opening-ready-cta"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="opening-subtitle" style={{ marginBottom: '1.15rem' }}>
                  Scroll down to enter the solar system
                </p>

                <div className="opening-bar" style={{ marginBottom: '1.25rem' }}>
                  <div
                    className="opening-bar-fill"
                    style={{ width: `${Math.max(12, Math.min(100, warp * 100))}%` }}
                  />
                </div>

                <button
                  className="opening-enter-btn"
                  onClick={() => {
                    warpTargetRef.current = 1;
                  }}
                >
                  <span>Enter Orbit</span>
                  <motion.span
                    animate={{ y: [0, 4, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                    style={{ display: 'inline-flex' }}
                  >
                    <ArrowDown size={14} />
                  </motion.span>
                </button>
              </motion.div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
