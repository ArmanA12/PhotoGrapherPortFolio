import React, { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, AnimatePresence } from 'motion/react';

export const CustomCursor = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [hoverType, setHoverType] = useState<'default' | 'button' | 'image' | 'text'>('default');
  
  // Outer Ring (Trails behind)
  const ringX = useMotionValue(-100);
  const ringY = useMotionValue(-100);
  const ringConfig = { damping: 20, stiffness: 100, mass: 0.8 };
  const ringXSpring = useSpring(ringX, ringConfig);
  const ringYSpring = useSpring(ringY, ringConfig);

  // Inner Dot (Fast, tracks exactly)
  const dotX = useMotionValue(-100);
  const dotY = useMotionValue(-100);
  const dotConfig = { damping: 30, stiffness: 400, mass: 0.2 };
  const dotXSpring = useSpring(dotX, dotConfig);
  const dotYSpring = useSpring(dotY, dotConfig);

  useEffect(() => {
    const moveCursor = (e: MouseEvent) => {
      ringX.set(e.clientX);
      ringY.set(e.clientY);
      dotX.set(e.clientX);
      dotY.set(e.clientY);
    };

    const handleMouseEnter = () => setIsVisible(true);
    const handleMouseLeave = () => setIsVisible(false);

    // Detect clickable elements for hover state formatting
    const handlePointerOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      
      const isClickable = target.closest('a, button, input, [role="button"]') || window.getComputedStyle(target).cursor === 'pointer';
      const isImageArea = target.closest('.group'); // Targeting our image wrappers specifically
      const isHeading = target.tagName.match(/^H[1-6]$/);
      
      if (isClickable) {
        setHoverType('button');
      } else if (isImageArea && !target.closest('nav')) { // Avoid firing 'image' type over navbar groups
        setHoverType('image');
      } else if (isHeading) {
        setHoverType('text');
      } else {
        setHoverType('default');
      }
    };
    
    const handlePointerOut = () => {
       setHoverType('default');
    };

    window.addEventListener('mousemove', moveCursor);
    window.addEventListener('mouseenter', handleMouseEnter);
    window.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('pointerover', handlePointerOver, { capture: true });
    window.addEventListener('pointerout', handlePointerOut, { capture: true });

    setIsVisible(true); 

    return () => {
      window.removeEventListener('mousemove', moveCursor);
      window.removeEventListener('mouseenter', handleMouseEnter);
      window.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('pointerover', handlePointerOver, { capture: true });
      window.removeEventListener('pointerout', handlePointerOut, { capture: true });
    };
  }, []);

  // Variants to control the visual states across both parts
  const ringVariants = {
    default: { width: 40, height: 40, opacity: 0.5, backgroundColor: 'transparent', border: '1px solid rgba(255,255,255,0.3)' },
    button: { width: 60, height: 60, opacity: 0.1, backgroundColor: 'rgba(220, 38, 38, 1)', border: 'none' }, // Huge red splat
    image: { width: 80, height: 80, opacity: 1, backgroundColor: 'transparent', border: '2px solid rgba(255,255,255,1)' }, // Solid white circle
    text: { width: 40, height: 40, opacity: 0.5, backgroundColor: 'transparent', border: '1px solid rgba(255,255,255,0.1)' } // Subdued ring
  };

  const dotVariants = {
    default: { width: 8, height: 8, opacity: 1, backgroundColor: '#ffffff' },
    button: { width: 0, height: 0, opacity: 0 }, // Hide dot inside button
    image: { width: 4, height: 4, opacity: 1, backgroundColor: '#dc2626' }, // Tiny red dot for precision over images
    text: { width: 6, height: 32, opacity: 1, backgroundColor: '#dc2626', borderRadius: "2px" } // Caret shape for text
  };

  return (
    <>
      {/* Outer Trailing Ring */}
      <motion.div
        className="fixed top-0 left-0 rounded-full pointer-events-none z-100 items-center justify-center mix-blend-difference hidden md:flex"
        style={{
          x: ringXSpring,
          y: ringYSpring,
          translateX: '-50%',
          translateY: '-50%',
          opacity: isVisible ? 1 : 0,
        }}
        variants={ringVariants}
        animate={hoverType}
        transition={{ type: 'spring', stiffness: 200, damping: 25, mass: 0.5 }}
      >
        {/* Optional text inside ring for specific hovers */}
        <AnimatePresence>
            {hoverType === 'image' && (
                <motion.span 
                    initial={{ opacity: 0, scale: 0.5 }} 
                    animate={{ opacity: 1, scale: 1 }} 
                    exit={{ opacity: 0, scale: 0.5 }}
                    className="text-white text-[8px] tracking-[0.2em] font-bold uppercase"
                >
                    View
                </motion.span>
            )}
        </AnimatePresence>
      </motion.div>

      {/* Inner Fast Dot */}
      <motion.div
        className="fixed top-0 left-0 rounded-full pointer-events-none z-100 mix-blend-difference hidden md:block" // Hidden on mobile
        style={{
          x: dotXSpring,
          y: dotYSpring,
          translateX: '-50%',
          translateY: '-50%',
          opacity: isVisible ? 1 : 0,
        }}
        variants={dotVariants}
        animate={hoverType}
        transition={{ type: 'spring', stiffness: 400, damping: 20, mass: 0.1 }}
      />
    </>
  );
};
