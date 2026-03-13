import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export const IntroLoader = ({ onComplete }: { onComplete: () => void }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Rapidly scale to 100%
    let start = 0;
    const end = 100;
    const duration = 2000; // 2 seconds
    let startTime: number | null = null;

    const animateProgress = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsedTime = timestamp - startTime;
      const currentProgress = Math.min((elapsedTime / duration) * end, end);

      // Add a slight ease-out effect to the counter
      const easeOutExpo = (x: number): number => {
        return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
      };
      
      const easedProgress = easeOutExpo(currentProgress / 100) * 100;
      
      setProgress(Math.floor(easedProgress));

      if (elapsedTime < duration) {
        requestAnimationFrame(animateProgress);
      } else {
        // Hold at 100% briefly before completing
        setTimeout(() => {
           onComplete();
        }, 800);
      }
    };

    requestAnimationFrame(animateProgress);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 1.2, ease: [0.76, 0, 0.24, 1] } }}
      className="fixed inset-0 z-100 flex flex-col items-center justify-center bg-[#050505] overflow-hidden"
    >
      {/* Noise overlay specific to loader */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-[0.05] mix-blend-overlay"
        style={{
          backgroundImage: `url("https://grainy-gradients.vercel.app/noise.svg")`,
          backgroundSize: '150px',
        }}
      />

      <div className="relative flex flex-col items-center w-full max-w-7xl px-8">
        <motion.div 
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex flex-col items-start w-full md:w-auto md:items-center"
        >
            <span className="text-red-600 text-[10px] tracking-[0.4em] uppercase font-bold mb-4">Initializing Sequence</span>
            <div className="flex items-baseline gap-2 md:gap-4 overflow-hidden">
                <motion.span 
                  className="text-white text-7xl md:text-[12rem] font-bold tracking-tighter leading-none"
                >
                  {progress.toString().padStart(3, '0')}
                </motion.span>
                <span className="text-white/40 text-2xl md:text-5xl font-light">%</span>
            </div>
            
            {/* Progress Bar under number */}
            <div className="w-full h-px bg-white/10 mt-8 relative overflow-hidden">
                <motion.div 
                    className="absolute top-0 left-0 h-full bg-red-600"
                    style={{ width: `${progress}%` }}
                    transition={{ duration: 0.1 }}
                />
            </div>
        </motion.div>
      </div>
      
      {/* Massive subtle text in background */}
      <motion.div 
        initial={{ scale: 1.1, opacity: 0 }}
        animate={{ scale: 1, opacity: 0.03 }}
        transition={{ duration: 2.5, ease: "easeOut" }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none min-w-max"
      >
        <span className="text-[30vw] font-black text-white leading-none tracking-tighter mix-blend-overlay">VENSTYLER</span>
      </motion.div>

    </motion.div>
  );
};
