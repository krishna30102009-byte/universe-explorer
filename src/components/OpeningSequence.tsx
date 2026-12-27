import { AnimatePresence, motion } from 'framer-motion';

interface OpeningSequenceProps {
  visible: boolean;
  progress: number;
  label: string;
}

export function OpeningSequence({ visible, progress, label }: OpeningSequenceProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="opening-overlay"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04, filter: 'blur(8px)' }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="opening-emblem">
            <motion.div
              className="opening-ring"
              animate={{ rotate: 360 }}
              transition={{ duration: 12, ease: 'linear', repeat: Infinity }}
            />
            <motion.div
              className="opening-ring-inner"
              animate={{ rotate: -360 }}
              transition={{ duration: 7.5, ease: 'linear', repeat: Infinity }}
            />
            <motion.div
              className="opening-core"
              animate={{ scale: [1, 1.25, 1], opacity: [0.85, 1, 0.85] }}
              transition={{ duration: 2.2, ease: 'easeInOut', repeat: Infinity }}
            />
          </div>

          <motion.h1
            className="opening-title"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            Helios VII
          </motion.h1>

          <motion.p
            className="opening-subtitle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          >
            {label || 'Initializing planetary corridor'}
          </motion.p>

          <div className="opening-bar">
            <motion.div
              className="opening-bar-fill"
              initial={{ width: '0%' }}
              animate={{ width: `${Math.max(4, progress)}%` }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
            />
          </div>

          <div className="opening-percent">{Math.min(100, Math.round(progress))}%</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
