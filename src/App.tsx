import React, { useState, useEffect, useRef, Suspense } from "react";
import { motion, AnimatePresence, useScroll, useTransform } from "motion/react";
import Lenis from 'lenis';
import { ArrowRight } from "lucide-react";
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomCursor } from './components/CustomCursor';
import { MagneticButton } from './components/MagneticButton';
import { IntroLoader } from './components/IntroLoader';

import {
  USER_IMAGES,
  INITIAL_GRID,
  GALLERY_IMAGES,
  PORTFOLIO_DATA,
  CLIENTS,
  ColorCell
} from "./constants";
import TypewriterText from "./components/TypewriterText";
import Cube3D, { Cube3DHandle } from "./components/Cube3D";
import { RedFooter } from './components/RedFooter';

gsap.registerPlugin(ScrollTrigger);

// Lazy load heavy physics/canvas sections
const PhysicsSection = React.lazy(() => import('./components/PhysicsSection').then(m => ({ default: m.PhysicsSection })));
const StardustSection = React.lazy(() => import('./components/StardustSection').then(m => ({ default: m.StardustSection })));

const getRedImageUrl = (id: string) => `https://picsum.photos/seed/crimson-${id}/800/800`;

export default function App() {
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const cubeContainerRef = useRef<HTMLDivElement>(null);
  const cubeRef = useRef<Cube3DHandle>(null);
  const breakdownSectionRef = useRef<HTMLDivElement>(null);
  const breakdownImagesRef = useRef<HTMLDivElement[]>([]);
  const [selectedCell, setSelectedCell] = useState<ColorCell | null>(null);
  const [copied, setCopied] = useState(false);
  const contactHeadingRef = useRef<HTMLDivElement>(null);
  const [isPortraitHovered, setIsPortraitHovered] = useState(false);
  const [loaderFinished, setLoaderFinished] = useState(false);
  

  
  // Spotlight tracking
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  // Scroll Progress for Parallax
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 1000], [0, 200]);
  const y2 = useTransform(scrollY, [0, 1000], [0, -150]);
  const y3 = useTransform(scrollY, [0, 1000], [0, 300]);

  // Initialize Lenis Smooth Scroll
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    });

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    if (!cubeContainerRef.current || !breakdownSectionRef.current) return;

    const masterTl = gsap.timeline({
      scrollTrigger: {
        trigger: "#gallery-sequence",
        start: "top top",
        end: "+=200%",
        scrub: 1,
        pin: true,
        anticipatePin: 1,
      }
    });

    masterTl.to(cubeContainerRef.current, {
      scale: 5,
      opacity: 0,
      pointerEvents: "none",
      duration: 1.5,
      ease: "power2.inOut"
    });

    // Phase 2: Images emerge from the center
    masterTl.fromTo("#breakdown-header",
      { scale: 0, opacity: 0, y: 50 },
      { scale: 1, opacity: 1, y: 0, duration: 0.8 },
      0.8
    );

    masterTl.fromTo("#breakdown-grid",
      { marginTop: 0 },
      { marginTop: 80, duration: 0.8 },
      0.8
    );

    // Background transition to feel like a new section
    masterTl.to("#gallery-sequence", {
      backgroundColor: "#000000",
      duration: 1,
    }, 0.6);

    // FIND THIS SECTION IN YOUR masterTl useEffect
    breakdownImagesRef.current.forEach((img, i) => {
      if (!img) return;

      const col = i % 5;
      const row = Math.floor(i / 5);

      // We use 250 instead of 180 because the 30% larger boxes 
      // need a wider "spread" to look like they are exploding from one point.
      const xFrom = (col - 2) * 250;
      const yFrom = (row - 1.5) * 250;

      masterTl.fromTo(img,
        {
          scale: 0,
          x: xFrom, // Use 'x' instead of 'xPercent' for more predictable scaling
          y: yFrom, // Use 'y' instead of 'yPercent'
          opacity: 0,
          rotation: i % 2 === 0 ? 15 : -15
        },
        {
          scale: 1,
          x: 0,
          y: 0,
          opacity: 1,
          rotation: 0,
          duration: 1.5,
          ease: "power4.out"
        },
        0.8 // This ensures it starts right after the cube begins to fade
      );
    });
    
    // Phase 3: Hold the grid for a bit
    masterTl.to({}, { duration: 0.5 });

    return () => {
      masterTl.kill();
      // Only kill the ScrollTrigger associated with this specific timeline
      if (masterTl.scrollTrigger) masterTl.scrollTrigger.kill();
    };
  }, [selectedCell]);

  useEffect(() => {
    const interval = setInterval(() => {
      // Pick 5 random indices to split
      const newIndices = Array.from({ length: 5 }, () => Math.floor(Math.random() * 80));
      setFlippedIndices(newIndices);
      setTimeout(() => setFlippedIndices([]), 2000);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!contactHeadingRef.current) return;

    const chars = contactHeadingRef.current.querySelectorAll('.heading-char');

    gsap.fromTo(chars,
      {
        y: -100,
        opacity: 0,
        scale: 0.5
      },
      {
        scrollTrigger: {
          trigger: contactHeadingRef.current,
          start: "top 80%",
        },
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 1.5,
        ease: "bounce.out",
        stagger: 0.05
      }
    );
  }, []);

  const displayImages = [];
  for (let i = 0; i < 80; i++) {
    // Use the provided user images, cycling through them
    displayImages.push(USER_IMAGES[i % USER_IMAGES.length]);
  }

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { currentTarget, clientX, clientY } = e;
    const { left, top } = currentTarget.getBoundingClientRect();
    setMousePosition({
      x: clientX - left,
      y: clientY - top,
    });
  };

  return (
    <div className="relative min-h-screen bg-[#050505] overflow-x-hidden font-sans selection:bg-red-500/30">
      
      <AnimatePresence>
        {!loaderFinished && <IntroLoader onComplete={() => setLoaderFinished(true)} />}
      </AnimatePresence>

      {/* Global Cursor */}
      <CustomCursor />

      {/* Global Noise Overlay */}
      <div 
        className="fixed inset-0 z-40 pointer-events-none opacity-[0.03] mix-blend-overlay"
        style={{
          backgroundImage: `url("https://grainy-gradients.vercel.app/noise.svg")`,
          backgroundSize: '150px',
        }}
      />

      {/* Navbar */}
      <div className="fixed top-6 left-1/2 -translate-x-1/2 w-[90%] z-50 flex justify-center">
        <nav className="w-full px-6 py-3 flex items-center justify-between backdrop-blur-2xl bg-white/5 border-none rounded-full shadow-2xl">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center font-normal text-white italic shadow-lg shadow-red-600/20">V</div>
            <span className="text-white font-normal tracking-tighter text-xl">Venstyler</span>
          </div>


          <MagneticButton>
            <div className="bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-full font-normal text-xs tracking-widest flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-red-600/20 group">
              Connect
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </MagneticButton>
        </nav>
      </div>

      {/* Hero Section */}
      <section 
        className="relative min-h-screen flex items-center justify-center overflow-hidden" // Added overflow-hidden
        onMouseMove={handleHeroMouseMove}
      >
        {/* Full Screen Skewed Grid (Background) */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          {/* Dynamic Spotlight */}
          <div 
             className="absolute inset-0 z-30 transition-opacity duration-300 mix-blend-color-dodge pointer-events-none"
             style={{
               background: `radial-gradient(800px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(220,38,38,0.15), transparent 40%)`
             }}
          />
          <div
            className="absolute top-1/2 left-1/2 grid grid-cols-4 md:grid-cols-7 lg:grid-cols-10 grid-flow-dense gap-3 p-4 w-[250%] md:w-[180%] lg:w-[150%]"
            style={{
              transform: 'translate(-50%, -50%) rotate(15deg) skewX(-5deg)',
            }}
          >
            <AnimatePresence mode="popLayout">
              {displayImages.slice(0, 80).map((src, i) => {
                const isTall = i % 3 === 0;
                const spanClass = isTall ? 'row-span-3' : 'row-span-2';
                const isFlipped = flippedIndices.includes(i);

                return (
                  <motion.div
                    key={`img-${i}`}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    style={{
                      aspectRatio: isTall ? '1.1/1.8' : '1.1/1.2',
                      y: i % 3 === 0 ? y1 : ((i + 1) % 3 === 0 ? y2 : y3) // Column-based parallax
                    }}
                    transition={{
                      delay: (i % 40) * 0.015,
                      duration: 0.5,
                      ease: "easeOut"
                    }}
                    className={`${spanClass} overflow-hidden bg-zinc-900 shadow-2xl relative group`}
                  >
                    <div className="absolute inset-0 bg-red-600 flex items-center justify-center">
                      <span className="text-white font-normal text-2xl italic opacity-50">V</span>
                    </div>

                    <div className="absolute inset-0 z-10">
                      <motion.div
                        animate={{ y: isFlipped ? '-100%' : '0%' }}
                        transition={{ duration: 0.8, ease: [0.45, 0, 0.55, 1] }}
                        className="absolute top-0 left-0 w-full h-1/2 overflow-hidden"
                      >
                        <img
                          src={src}
                          alt=""
                          className="w-full h-[200%] object-cover transition-transform duration-700 group-hover:scale-110"
                          referrerPolicy="no-referrer"
                        />
                      </motion.div>
                      <motion.div
                        animate={{ y: isFlipped ? '100%' : '0%' }}
                        transition={{ duration: 0.8, ease: [0.45, 0, 0.55, 1] }}
                        className="absolute bottom-0 left-0 w-full h-1/2 overflow-hidden"
                      >
                        <img
                          src={src}
                          alt=""
                          className="w-full h-[200%] object-cover transition-transform duration-700 group-hover:scale-110"
                          style={{ objectPosition: 'center bottom' }}
                          referrerPolicy="no-referrer"
                        />
                      </motion.div>
                    </div>

                    <div className="absolute inset-0 bg-black/20 mix-blend-multiply z-20 pointer-events-none" />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Subtle black overlay for text readability */}
        <div className="absolute inset-0 z-10 pointer-events-none bg-black/24" />

        {/* Hero Content */}
        <div className="relative z-20 text-center px-6 mix-blend-difference pointer-events-none">
          <div className="max-w-2xl w-full">
            <h1 className="text-white text-5xl md:text-7xl font-normal tracking-tighter leading-[0.9] mb-8 select-none">
               <motion.span
                 initial="hidden"
                 animate={loaderFinished ? "visible" : "hidden"}
                 variants={{
                   hidden: { opacity: 0 },
                   visible: {
                     opacity: 1,
                     transition: { staggerChildren: 0.04, delayChildren: 0.2 }
                   }
                 }}
                 className="inline-block"
               >
                 {"Visual Narratives".split("").map((char, index) => (
                   <div key={index} className="inline-block overflow-hidden">
                     <motion.span
                       className="inline-block"
                       variants={{
                         hidden: { y: "110%", rotate: 5 },
                         visible: { y: "0%", rotate: 0, transition: { duration: 1.1, ease: [0.76, 0, 0.24, 1] } }
                       }}
                     >
                       {char === " " ? "\u00A0" : char}
                     </motion.span>
                   </div>
                 ))}
               </motion.span>
              <br />
              <motion.span
                 initial="hidden"
                 animate={loaderFinished ? "visible" : "hidden"}
                 variants={{
                   hidden: { opacity: 0 },
                   visible: {
                     opacity: 1,
                     transition: { staggerChildren: 0.04, delayChildren: 0.8 } // Delay after main text
                   }
                 }}
                 className="text-red-600 inline-block"
               >
                 {"In Timeless Frames".split("").map((char, index) => (
                   <div key={index} className="inline-block overflow-hidden">
                      <motion.span
                        className="inline-block"
                        variants={{
                         hidden: { y: "110%", rotate: -5 },
                         visible: { y: "0%", rotate: 0, transition: { duration: 1.1, ease: [0.76, 0, 0.24, 1] } }
                        }}
                      >
                        {char === " " ? "\u00A0" : char}
                      </motion.span>
                   </div>
                 ))}
               </motion.span>
            </h1>

            <motion.p 
              initial={{ opacity: 0, clipPath: 'inset(100% 0 0 0)' }}
              animate={loaderFinished ? { opacity: 1, clipPath: 'inset(0% 0 0 0)' } : { opacity: 0, clipPath: 'inset(100% 0 0 0)' }}
              transition={{ duration: 1.2, ease: [0.76, 0, 0.24, 1], delay: 1.5 }}
              className="text-white/90 text-[20px] font-normal leading-none max-w-3xl mx-auto"
            >
              Exploring the intersection of human experience and aesthetic precision through a lens of light, shadow, and raw emotion.
            </motion.p>
          </div>
        </div>
      </section>

      {/* Gallery & Breakdown Sequence */}
      <section id="gallery-sequence" className="relative bg-black">
        <div className="min-h-screen sticky top-0 flex items-center justify-center overflow-visible py-20">
          {/* Cube Container */}
          <div ref={cubeContainerRef} className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 origin-center">
            <div className="max-w-7xl w-full mb-10  pb-4 text-center">
              <h2 className="text-white text-xl md:text-[4.5rem] font-normal tracking-tighter leading-none">
                Selected <span className="text-red-600 ">Archive</span>
              </h2>
            </div>

            <div className="relative w-full h-[60vh] md:h-[70vh] flex items-center justify-center overflow-visible">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.08)_0,transparent_70%)] pointer-events-none" />
              <div className="w-full h-full max-w-[800px] max-h-[800px] relative z-20 flex items-center justify-center">
                <Cube3D ref={cubeRef} autoRotate={true} images={GALLERY_IMAGES} />
              </div>

            </div>
          </div>

          {/* Breakdown Grid (Hidden initially, emerges from center) */}
          {/* Breakdown Grid (Hidden initially, emerges from center) */}
          <div
            ref={breakdownSectionRef}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center pointer-events-none px-6"
            style={{ marginTop: '800px', height: '1000px' }} // Increased height to accommodate 30% larger boxes
          >
            <div className="text-center mb-12 opacity-0 scale-0" id="breakdown-header">
              <span className="text-red-600 text-[10px] tracking-[0.5em] uppercase font-bold mb-3 block">Visual Deconstruction</span>
              <h2 className="text-white text-3xl md:text-[4.5rem] font-normal tracking-tighter">Deconstructed Perspectives</h2>
            </div>

            {/* 1. max-w-[90rem] provides the 30% size increase.
      2. gap-6 ensures the larger boxes don't touch.
  */}
            <div
              id="breakdown-grid"
              className="w-full max-w-[90rem] aspect-[16/10] grid grid-cols-5 grid-rows-4 gap-3 relative overflow-visible pointer-events-auto"
            >
              {INITIAL_GRID.map((cell, i) => (
                <motion.div
                  key={cell.id}
                  ref={(el) => { if (el) breakdownImagesRef.current[i] = el; }}
                  layoutId={cell.id}
                  onClick={() => !cell.isGray && setSelectedCell(cell)}
                  // Standard p-4 for image boxes, and p-2 for transparent boxes as requested
                  className={`relative cursor-pointer group border-[0.5px] border-white/10 overflow-hidden opacity-0 scale-0 ${cell.isGray ? 'p-4' : 'p-4'}`}
                  style={{
                    backgroundColor: cell.isGray ? '#000000' : cell.color
                  }}
                  whileHover={{
                    scale: cell.isGray ? 1 : 1.05,
                    zIndex: 50,
                  }}
                  transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                >
                  {/* 1. THE NOISE TEXTURE OVERLAY (Applies to both) */}
                  <div
                    className="absolute inset-0 z-10 pointer-events-none opacity-[0.25] mix-blend-overlay"
                    style={{
                      backgroundImage: `url("https://grainy-gradients.vercel.app/noise.svg")`,
                      backgroundSize: '200px', // Adjust size for grain density
                    }}
                  />

                  {/* 2. IMAGE BOX LOGIC */}
                  {cell.imageUrl ? (
                    <motion.div 
                      className="relative w-full h-full overflow-hidden pointer-events-none bg-black"
                      whileHover="hover"
                      initial="initial"
                    >
                      <motion.img
                        src={cell.imageUrl}
                        alt="Red Abstract"
                        className="absolute inset-0 w-full h-full object-cover mix-blend-screen opacity-60"
                        variants={{
                            initial: { scale: 1, filter: "grayscale(100%)", opacity: 0.6 },
                            hover: { scale: 1.15, filter: "grayscale(0%)", opacity: 1, transition: { duration: 0.8, ease: [0.33, 1, 0.68, 1] }}
                        }}
                        referrerPolicy="no-referrer"
                      />
                      
                      {/* Dramatic reveal overlay */}
                      <motion.div
                        className="absolute inset-0 bg-red-600 mix-blend-color z-20"
                        variants={{
                            initial: { opacity: 0.8 },
                            hover: { opacity: 0, transition: { duration: 0.5 } }
                        }}
                      />
                      
                      {/* Geometric cut reveal */}
                      <motion.div
                        className="absolute inset-0 bg-white z-30 mix-blend-exclusion"
                        variants={{
                           initial: { clipPath: "circle(0% at 50% 50%)" },
                           hover: { clipPath: "circle(150% at 50% 50%)", transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1] } }
                        }}
                      />
                    </motion.div>
                  ) : (
                    /* 3. TRANSPARENT BOX LOGIC (Fully Black + Noise) */
                    <div className="w-full h-full border border-white/5 flex items-center justify-center relative bg-[#0d0d0d]">
                      {/* Subtle technical mark for empty boxes */}

                    </div>
                  )}


                </motion.div>
              ))}
            </div>











          </div>








        </div>
        {/* Spacer to drive the scroll sequence */}
        <div className="h-[250vh]" />
      </section>



      {/* About Section - Editorial Split */}
      <section id="about" className="relative py-24 md:py-44 bg-[#dc2626] z-40 overflow-hidden">

        {/* This is the Master Grid. 
    It creates 20 columns. 
    The 'gap-[2px]' is what creates the PHYSICAL cut you are looking for.
  */}
        <div className="absolute inset-0 grid grid-cols-20 gap-[2px] w-full h-full pointer-events-none">
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className="h-full w-full bg-transparent border-r border-black/5"
            />
          ))}
        </div>

        {/* To make the content look cut, we use a CSS MASK on the main container.
    This 'erases' 2px of space every 5% of the width, exactly matching 
    the columns above.
  */}
        <div
          className="relative z-10"
          style={{
            WebkitMaskImage: `repeating-linear-gradient(
        to right,
        black 0%,
        black calc(5% - 2px),
        transparent calc(5% - 2px),
        transparent 5%
      )`,
            maskImage: `repeating-linear-gradient(
        to right,
        black 0%,
        black calc(5% - 2px),
        transparent calc(5% - 2px),
        transparent 5%
      )`
          }}
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-20 items-center">

              {/* Text Content */}
              <div className="lg:col-span-5 order-2 lg:order-1">
                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.2, ease: [0.19, 1, 0.22, 1] }}
                  className="space-y-12"
                >
                  <div className="inline-block">
                    <span className="text-white text-[10px] tracking-[0.8em] uppercase font-bold bg-black px-4 py-2">
                      MY Philosophy
                    </span>
                  </div>

                  <h2 className="text-white text-6xl md:text-[7rem] font-normal tracking-tighter leading-[0.8] uppercase">
                    Physical <br />
                    <span className=" text-black font-semibold">Slices</span> <br />
                    Archive.
                  </h2>

                  <p className="text-white text-xl leading-relaxed font-light max-w-md">
                    Every vertical line here is a 2px deletion. The red you see is not a line; it is the floor behind the content.
                  </p>

                  <div className="pt-12 border-t border-black/20 grid grid-cols-2 gap-12">
                    <div>
                      <h4 className="text-black text-[9px] tracking-[0.4em] uppercase mb-4 font-black">Awards</h4>
                      <p className="text-white/90 text-xs leading-loose uppercase tracking-widest font-medium">
                        Visual Arts Gold '23 <br />
                        IPA Pro Winner
                      </p>
                    </div>
                    <div>
                      <h4 className="text-black text-[9px] tracking-[0.4em] uppercase mb-4 font-black">Presence</h4>
                      <p className="text-white/90 text-xs leading-loose uppercase tracking-widest font-medium">
                        Mumbai / MH <br />
                        Tokyo / JP
                      </p>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Image Side */}
              <motion.div
                initial={{ opacity: 0, scale: 1.1 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.5, ease: [0.19, 1, 0.22, 1] }}
                className="lg:col-span-7 order-1 lg:order-2 relative"
                onMouseEnter={() => setIsPortraitHovered(true)}
                onMouseLeave={() => setIsPortraitHovered(false)}
              >
                <div className="aspect-[4/5] overflow-hidden bg-black relative group cursor-crosshair">
                  <motion.div
                    initial={{ clipPath: 'inset(0 0 100% 0)' }}
                    whileInView={{ clipPath: 'inset(0 0 0% 0)' }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.8, ease: [0.19, 1, 0.22, 1], delay: 0.2 }}
                    className="w-full h-full"
                  >
                    <img
                      src='https://images.unsplash.com/photo-1724086575186-2d025c8b081a?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1yZWxhdGVkfDEwfHx8ZW58MHx8fHx8'
                      alt="Portrait"
                      className={`w-full h-full object-cover transition-all duration-1000 ease-[0.19,1,0.22,1] shadow-2xl ${isPortraitHovered ? 'scale-110 brightness-[0.4] grayscale-0 contrast-125' : 'contrast-[1.4] brightness-[0.9] mix-blend-luminosity'}`}
                      referrerPolicy="no-referrer"
                    />
                  </motion.div>

                  {/* Typewriter Overlay */}
                  <AnimatePresence>
                    {isPortraitHovered && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-20 flex flex-col items-start justify-center p-8 md:p-12 text-left pointer-events-none"
                      >
                        <div className="space-y-6 max-w-xl">
                          <h3 className="text-red-600 text-[10px] tracking-[0.4em] uppercase font-black">
                            <TypewriterText text="THE VISIONARY" speed={50} />
                          </h3>
                          <div className="text-white text-xl md:text-2xl font-light leading-relaxed tracking-tight space-y-4">
                            <p>
                              <TypewriterText
                                text="We believe that every pixel tells a story, and every interaction is an opportunity for resonance. Our process is rooted in the intersection of radical creativity and technical precision."
                                delay={800}
                                speed={20}
                                highlight="full"
                              />
                            </p>
                            <p>
                              <TypewriterText
                                text="From the initial spark of an idea to the final polished frame, we focus on crafting immersive digital experiences that challenge the status quo and push the boundaries of digital narrative. We are architecting legacies for brands that dare to be different."
                                delay={4500}
                                speed={20}
                                highlight="full"
                              />
                            </p>
                          </div>
                          <div className="h-px bg-red-600/50 mt-8 w-24" />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Subtle noise or grain could go here for extra premium feel */}
                  <div className="absolute inset-0 bg-noise opacity-[0.03] pointer-events-none" />
                </div>
              </motion.div>

            </div>
          </div>
        </div>
      </section>



      {/* Press & Client Marquee */}
      <section className="py-24 md:py-32 bg-[#050505] border-t border-b border-white/10 overflow-hidden relative">
          <div className="absolute inset-y-0 left-0 w-32 bg-linear-to-r from-[#050505] to-transparent z-10 pointer-events-none" />
          <div className="absolute inset-y-0 right-0 w-32 bg-linear-to-l from-[#050505] to-transparent z-10 pointer-events-none" />
          
          <div className="flex w-[200%] whitespace-nowrap animate-marquee">
              {/* Output Clients list three times to ensure ultra-smooth infinite loop */}
              {[...CLIENTS, ...CLIENTS, ...CLIENTS].map((client, idx) => (
                  <div key={idx} className="flex items-center group">
                      <span className="text-4xl md:text-7xl lg:text-9xl font-bold tracking-tighter text-white/10 mx-8 md:mx-16 uppercase transition-colors duration-300 hover:text-white group-hover:drop-shadow-[0_0_15px_rgba(255,0,0,0.5)] cursor-default">
                          {client}
                      </span>
                      {idx !== (CLIENTS.length * 3) - 1 && (
                          <div className="w-3 h-3 md:w-4 md:h-4 bg-red-600 shrink-0 rotate-45" />
                      )}
                  </div>
              ))}
          </div>
          
          <style dangerouslySetInnerHTML={{__html: `
            @keyframes marquee {
              0% { transform: translateX(0); }
              100% { transform: translateX(-33.33%); } /* Since we tripled the array, we offset by exactly one array length */
            }
            .animate-marquee {
              animation: marquee 30s linear infinite;
            }
            .animate-marquee:hover {
               animation-play-state: paused;
            }
          `}} />
      </section>

      {/* Contact Section - Awwwards Style v2 */}
      <section id="contact" className="relative min-h-screen bg-[#050505] overflow-hidden flex flex-col justify-between pt-32 pb-12 px-6 lg:px-12 border-t border-white/10">

        {/* Massive Background Text */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full text-center pointer-events-none mix-blend-screen select-none">
          <h2
            className="text-[35vw] font-black leading-none tracking-tighter text-transparent bg-clip-text"
            style={{
              backgroundImage: `url(https://images.unsplash.com/photo-1758812098363-c21a6d862fa8?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1yZWxhdGVkfDQzfHx8ZW58MHx8fHx8), url(https://images.unsplash.com/photo-1719072497482-4923772f3d7e?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1yZWxhdGVkfDk0fHx8ZW58MHx8fHx8), url(https://images.unsplash.com/photo-1737085189345-73e77b537955?w=600&auto=format&fit=crop&q=80&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1yZWxhdGVkfDg3fHx8ZW58MHx8fHx8), url(https://media.istockphoto.com/id/1418578968/photo/red-background-stripes-3d-wavy-pattern-elegant-abstract-striped-pattern.webp?a=1&b=1&s=612x612&w=0&k=20&c=5i2iJfQZznHzqIYn4b4DcYSjI_pFyRV6q52Z-VH_N78=), url(https://media.istockphoto.com/id/1357633171/vector/abstract-red-background-geometric-texture.jpg?s=612x612&w=0&k=20&c=UpeHJAGygXLdEeeCBwHwL_SM9uYS-lMIFcGrw5rYonQ=)`,
              backgroundSize: '20% 100%, 20% 100%, 20% 100%, 20% 100%, 20% 100%',
              backgroundPosition: '0% 0, 25% 0, 50% 0, 75% 0, 100% 0',
              backgroundRepeat: 'no-repeat',
              WebkitTextFillColor: 'transparent',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text'
            }}
          >
            TALK.
          </h2>
        </div>

        {/* Main Centered Content Layout */}
        <div className="relative z-10 flex flex-col items-center text-center max-w-5xl w-full">

          <div
            ref={contactHeadingRef}
            className="mb-16"
          >
            <div className="flex items-center justify-start gap-3 mb-8">

              <span className="text-white bg-red-600 px-4 py-2 text-[10px] tracking-[0.4em] uppercase font-bold">New Project</span>
            </div>

            <h2 className="text-white text-5xl md:text-[8rem] font-normal tracking-tighter leading-[0.85] w-full">
              {"Got a vision?".split("").map((c, i) => (
                <span key={`v1-${i}`} className="inline-block heading-char">{c === " " ? "\u00A0" : c}</span>
              ))}
              <br />
              <span className="  text-red-600 font-normal whitespace-nowrap">
                {"Let's build it.".split("").map((c, i) => (
                  <span key={`v2-${i}`} className="inline-block heading-char">{c === " " ? "\u00A0" : c}</span>
                ))}
              </span>
            </h2>
          </div>

          {/* Single Line Input Form for Email */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1, delay: 0.2 }}
            className="w-full max-w-3xl"
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (isSubmitting) return;
                setIsSubmitting(true);

                const formData = new FormData(e.currentTarget);
                const data = Object.fromEntries(formData.entries());

                try {
                  const res = await fetch('/api/contact', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                  });
                  if (res.ok) {
                    alert('Request sent successfully!');
                    (e.target as HTMLFormElement).reset();
                  } else {
                    alert('Failed to send request. Please try again.');
                  }
                } catch (err) {
                  console.error(err);
                  alert('An error occurred. Please try again.');
                } finally {
                  setIsSubmitting(false);
                }
              }}
              className="relative group w-full"
            >
              {/* Expanding border line on hover/focus */}
              <div className="absolute -inset-1 bg-linear-to-r from-red-600/0 via-red-600/20 to-red-600/0 rounded-full blur opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

              <div className="relative flex flex-col md:flex-row items-center gap-2 md:gap-0 bg-white/5 border border-white/10 rounded-3xl md:rounded-full p-2 backdrop-blur-xl hover:border-white/30 transition-colors duration-500 focus-within:border-red-600/50 focus-within:bg-white/10 w-full">
                <input
                  name="email"
                  required
                  disabled={isSubmitting}
                  type="email"
                  className="w-full md:w-auto grow bg-transparent text-white text-lg md:text-xl font-light px-8 py-4 focus:outline-none disabled:opacity-50 placeholder:text-white/20 text-center md:text-left rounded-full"
                  placeholder="Enter your email address..."
                />

                {/* Submit button inside the input styling */}
                <MagneticButton 
                  type="submit" 
                  disabled={isSubmitting} 
                  className="w-full md:w-auto shrink-0"
                >
                  <div
                    className="w-full group/btn relative overflow-hidden rounded-full bg-white px-8 md:px-12 py-4 md:py-5 transition-all duration-700 hover:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {/* Fill effect on hover */}
                    <div className="absolute inset-0 translate-y-full bg-red-600 transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover/btn:translate-y-0" />

                    <span className="relative z-10 flex items-center justify-center gap-3 text-black group-hover/btn:text-white transition-colors duration-500">
                      <span className="text-xs md:text-sm font-bold uppercase tracking-[0.2em] whitespace-nowrap">
                        {isSubmitting ? 'Sending...' : 'Transmit Request'}
                      </span>
                      <div className="w-6 h-6 rounded-full border border-current hidden items-center justify-center -rotate-45 group-hover/btn:rotate-0 transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] md:flex">
                        <ArrowRight size={12} />
                      </div>
                    </span>
                  </div>
                </MagneticButton>
              </div>
            </form>
          </motion.div>
        </div>

        {/* Bottom Social Footer embedded in section */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1, delay: 0.6 }}
          className="w-full mt-24 flex items-center justify-between text-[10px] tracking-[0.4em] uppercase text-white/40"
        >
          <span>© {new Date().getFullYear()}</span>
          <div className="flex gap-6 md:gap-12">
            {['Ig', 'Be', 'Tw', 'In'].map((platform) => (
              <a key={platform} href="#" className="hover:text-white hover:-translate-y-1 transition-all duration-300">
                {platform}
              </a>
            ))}
          </div>
          <span className="hidden md:inline">Made with intent</span>
        </motion.div>

      </section>
{/* 
      <Suspense fallback={null}>
        <PhysicsSection />
      </Suspense> */}
      <RedFooter />
      <Suspense fallback={null}>
        <StardustSection />
      </Suspense>
      


      {/* Selection Modal / Sidebar */}
      <AnimatePresence>
        {selectedCell && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="fixed right-0 top-0 bottom-0 w-80 bg-zinc-950 shadow-2xl z-50 p-8 flex flex-col gap-8 border-l border-white/5"
          >
            <div className="flex justify-between items-start">
              <h2 className="text-2xl font-bold tracking-tighter text-white">Color Details</h2>
              <button
                onClick={() => setSelectedCell(null)}
                className="p-2 hover:bg-white/5 rounded-lg transition-colors"
              >
                <svg className="w-6 h-6 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div
              className="w-full aspect-square rounded-2xl shadow-inner border border-white/5 overflow-hidden relative"
            >
              {selectedCell.imageUrl && (
                <img
                  src={selectedCell.imageUrl}
                  alt="Selected Color"
                  className="absolute inset-0 w-full h-full object-cover mix-blend-multiply"
                  referrerPolicy="no-referrer"
                />
              )}
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Hex Code</label>
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                  <span className="font-mono font-bold text-lg text-white">{selectedCell.color}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(selectedCell.color);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="text-[10px] font-bold uppercase tracking-tighter hover:text-red-600 transition-colors text-zinc-400"
                  >
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Row</label>
                  <div className="p-3 bg-white/5 rounded-xl border border-white/5 font-mono font-bold text-white">
                    {selectedCell.row + 1}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Column</label>
                  <div className="p-3 bg-white/5 rounded-xl border border-white/5 font-mono font-bold text-white">
                    {selectedCell.col + 1}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-auto">
              <button
                onClick={() => setSelectedCell(null)}
                className="w-full py-4 bg-white text-black rounded-2xl font-bold hover:bg-zinc-200 transition-colors"
              >
                Close Panel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

