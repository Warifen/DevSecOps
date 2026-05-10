import { motion } from 'framer-motion';

/**
 * Animated mesh-gradient background with floating blurred blobs.
 * Pure CSS+SVG — no WebGL, very low CPU.
 */
export default function AnimatedBackground() {
  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden bg-ink-950">
      {/* Mesh gradient base */}
      <div className="absolute inset-0 bg-mesh opacity-90" />

      {/* Floating blobs */}
      <motion.div
        className="absolute -top-40 -left-40 w-[42rem] h-[42rem] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(124,58,237,0.45) 0%, transparent 60%)',
          filter: 'blur(80px)',
        }}
        animate={{ x: [0, 60, -30, 0], y: [0, -40, 30, 0], scale: [1, 1.1, 0.95, 1] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute top-1/2 -right-40 w-[38rem] h-[38rem] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(6,182,212,0.4) 0%, transparent 60%)',
          filter: 'blur(80px)',
        }}
        animate={{ x: [0, -40, 30, 0], y: [0, 30, -40, 0], scale: [1, 0.95, 1.1, 1] }}
        transition={{ duration: 25, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -bottom-32 left-1/3 w-[30rem] h-[30rem] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(236,72,153,0.32) 0%, transparent 60%)',
          filter: 'blur(80px)',
        }}
        animate={{ x: [0, -30, 40, 0], y: [0, -30, 20, 0], scale: [1, 1.05, 0.9, 1] }}
        transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 40%, #000 30%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 60% at 50% 40%, #000 30%, transparent 80%)',
        }}
      />

      {/* Subtle vignette */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-ink-950/80" />
    </div>
  );
}
