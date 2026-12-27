import { motion } from 'framer-motion';
import { BarChart3, Eye, EyeOff, Pause, Play } from 'lucide-react';
import { PLANETS } from '../data/planets';

interface NavbarProps {
  activePlanetIndex: number;
  motionPlaying: boolean;
  focusMode: boolean;
  onJumpToPlanet: (index: number) => void;
  onJumpTop: () => void;
  onJumpAtlas: () => void;
  onToggleMotion: () => void;
  onToggleFocus: () => void;
}

export function Navbar({
  activePlanetIndex,
  motionPlaying,
  focusMode,
  onJumpToPlanet,
  onJumpTop,
  onJumpAtlas,
  onToggleMotion,
  onToggleFocus,
}: NavbarProps) {
  return (
    <motion.header
      className="navbar"
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      <button className="navbar-brand" onClick={onJumpTop} aria-label="Return to top">
        <span className="brand-dot" />
        <span>Helios VII</span>
      </button>

      <nav className="navbar-center" aria-label="Planet navigation">
        {PLANETS.map((planet, idx) => {
          const isActive = idx === activePlanetIndex;
          return (
            <button
              key={planet.id}
              onClick={() => onJumpToPlanet(idx)}
              className={`nav-pill ${isActive ? 'active' : ''}`}
              title={planet.name}
            >
              {isActive && (
                <motion.span
                  layoutId="nav-active-pill"
                  className="nav-pill-bg"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <span>{planet.code}</span>
            </button>
          );
        })}
      </nav>

      <div className="navbar-actions">
        <button
          className="icon-chip"
          onClick={onJumpAtlas}
          title="Compare all 7 worlds"
        >
          <BarChart3 size={14} />
          <span className="chip-label">Atlas</span>
        </button>

        <button
          className={`icon-chip ${!motionPlaying ? 'active' : ''}`}
          onClick={onToggleMotion}
          title={motionPlaying ? 'Pause planetary rotation' : 'Resume planetary rotation'}
        >
          {motionPlaying ? <Pause size={13} /> : <Play size={13} />}
          <span className="chip-label">{motionPlaying ? 'Orbit' : 'Paused'}</span>
        </button>

        <button
          className={`icon-chip ${focusMode ? 'active' : ''}`}
          onClick={onToggleFocus}
          title={focusMode ? 'Show interface' : 'Focus mode: hide text'}
        >
          {focusMode ? <Eye size={14} /> : <EyeOff size={14} />}
          <span className="chip-label">{focusMode ? 'Show UI' : 'Clean'}</span>
        </button>
      </div>
    </motion.header>
  );
}
