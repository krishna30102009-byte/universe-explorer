import type { CSSProperties } from 'react';
import { PLANETS } from '../data/planets';

interface OrbitalRailProps {
  activePlanetIndex: number;
  scrollProgress: number;
  focusMode: boolean;
  onJumpToPlanet: (index: number) => void;
}

export function OrbitalRail({
  activePlanetIndex,
  scrollProgress,
  focusMode,
  onJumpToPlanet,
}: OrbitalRailProps) {
  return (
    <aside
      className={`orbital-rail ${focusMode ? 'focus-hidden' : ''}`}
      aria-label="Orbital scroll progress"
    >
      <div className="rail-line">
        <div
          className="rail-line-fill"
          style={{ height: `${Math.min(100, Math.max(0, scrollProgress * 100))}%` }}
        />
      </div>
      {PLANETS.map((planet, idx) => {
        const isActive = idx === activePlanetIndex;
        return (
          <button
            key={planet.id}
            onClick={() => onJumpToPlanet(idx)}
            className={`rail-item ${isActive ? 'active' : ''}`}
            style={{ '--item-accent': planet.accent } as CSSProperties}
            aria-label={`Jump to ${planet.name}`}
          >
            <span className="rail-label">{planet.name}</span>
            <span className="rail-dot">
              <span className="rail-dot-core" />
            </span>
          </button>
        );
      })}
    </aside>
  );
}
