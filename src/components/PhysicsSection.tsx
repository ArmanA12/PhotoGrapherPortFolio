import React, { useEffect, useRef, useState, useCallback, forwardRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types & Constants ---
interface BallPhysics {
    id: string;
    label: string;
    x: number;
    y: number;
    vx: number;
    vy: number;
    rotation: number;
    vRotation: number;
    width: number;
    height: number;
    mass: number;
    isSleeping: boolean;
    el: HTMLDivElement | null;
}

const MAX_SIM_WIDTH = 1440;
const PHYSICS_SUBSTEPS = 12;
const LABELS = [
    "Editorial", "Studio", "Fashion", "Beauty",
    "Commercial shoooting", "Inspiration Shooting", "Wedding Shooting",
    "imotion", "LIFESTYLE", "Postratit", "STREET"
];

// --- Internal Components ---

// --- Internal Components ---

const BouncingCircle = forwardRef<HTMLDivElement, { label: string }>(({ label }, ref) => {
    return (
        <div
            ref={ref}
            className="absolute top-0 left-0 flex items-center justify-center rounded-full select-none border border-white/5 title-sm will-change-transform w-[280px] h-[280px] cursor-grab active:cursor-grabbing transition-colors duration-300 shadow-2xl group overflow-hidden bg-white text-black hover:bg-red-600 hover:text-white"
            style={{ transform: 'translate3d(0, -1500px, 0)', opacity: 0, pointerEvents: 'auto' }}
        >
            <div className="flex flex-col items-center justify-center pointer-events-none px-8">
                <span className="text-center text-[18px] font-black tracking-widest uppercase leading-tight">
                    {label}
                </span>
            </div>
            {/* Subtle gloss effect */}
            <div className="absolute inset-0 bg-linear-to-tr from-white/0 via-white/20 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        </div>
    );
});

const MobileServicesList = () => {
    return (
        <div className="w-full bg-[#050505] py-20 px-6">
            <div className="flex flex-col gap-1">
                {LABELS.map((label, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.05, duration: 0.8, ease: [0.19, 1, 0.22, 1] }}
                        className="group py-6 border-b border-white/5 flex items-center justify-between"
                    >
                        <span className="text-white text-4xl md:text-6xl font-black tracking-tighter uppercase transition-colors duration-500 group-hover:text-red-600 italic">
                            {label}
                        </span>
                        <div className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center group-hover:bg-red-600 group-hover:border-red-600 transition-all duration-500">
                             <span className="text-white text-xs">→</span>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};

export const PhysicsSection = () => {
    const containerRef = useRef<HTMLElement>(null);
    const mouseRef = useRef({ x: -1000, y: -1000 });
    const rafRef = useRef<number | null>(null);
    const hasTriggeredRef = useRef(false);

    const [balls, setBalls] = useState<BallPhysics[]>([]);
    const [isInView, setIsInView] = useState(false);

    useEffect(() => {
        if (!containerRef.current) return;
        const fullWidth = containerRef.current.offsetWidth;
        const simWidth = Math.min(fullWidth, MAX_SIM_WIDTH);
        const offsetX = (fullWidth - simWidth) / 2;

        const initialBalls: BallPhysics[] = LABELS.map((label, i) => ({
            id: `circle-${i}`,
            label,
            x: offsetX + Math.random() * (simWidth - 280) + 140,
            y: -2000,
            vx: (Math.random() - 0.5) * 15,
            vy: 0,
            rotation: (Math.random() - 0.5) * 360,
            vRotation: 0,
            width: 280,
            height: 280,
            mass: 1,
            isSleeping: true,
            el: null,
        }));

        setBalls(initialBalls);
    }, []);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && !hasTriggeredRef.current) {
                    setIsInView(true);
                    hasTriggeredRef.current = true;
                    setBalls(current => current.map((b, i) => ({
                        ...b,
                        y: -200 - (i * 120),
                        vy: 15,
                        isSleeping: false
                    })));
                }
            },
            { threshold: 0.1 }
        );
        if (containerRef.current) observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, []);

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        mouseRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    };

    const handleMouseLeave = () => {
        mouseRef.current = { x: -1000, y: -1000 };
    };

    const triggerPulse = (e: React.MouseEvent) => {
        if (!containerRef.current) return;
        const containerRect = containerRef.current.getBoundingClientRect();
        const clickX = e.clientX - containerRect.left;
        const clickY = e.clientY - containerRect.top;

        balls.forEach(b => {
            const dx = b.x - clickX;
            const dy = b.y - clickY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const force = Math.max(0, 600 - dist) * 0.2;
            const angle = Math.atan2(dy, dx);
            b.vx += Math.cos(angle) * force;
            b.vy += Math.sin(angle) * force - 10;
            b.isSleeping = false;
        });
    };

    const update = useCallback(() => {
        if (balls.length === 0 || !containerRef.current || !isInView) {
            rafRef.current = requestAnimationFrame(update);
            return;
        }

        const friction = 0.98;
        const gravity = 0.35;
        const wallBounce = 0.5;
        const floorBounce = 0.5;
        const sleepThreshold = 0.15;
        const positionDamping = 0.4;
        const repulsionRadius = 450;
        const repulsionStrength = 0.6;

        const fullWidth = containerRef.current.offsetWidth;
        const ch = containerRef.current.offsetHeight;
        const simWidth = Math.min(fullWidth, MAX_SIM_WIDTH);
        const offsetX = (fullWidth - simWidth) / 2;
        const rightBound = offsetX + simWidth;
        const leftBound = offsetX;

        const { x: mx, y: my } = mouseRef.current;

        for (let step = 0; step < PHYSICS_SUBSTEPS; step++) {
            for (let i = 0; i < balls.length; i++) {
                const b = balls[i];
                if (!b.el) continue;

                const dxM = b.x - mx;
                const dyM = b.y - my;
                const distM = Math.sqrt(dxM * dxM + dyM * dyM);
                if (distM < repulsionRadius) {
                    b.isSleeping = false;
                    const force = (1 - distM / repulsionRadius) * repulsionStrength;
                    const angle = Math.atan2(dyM, dxM);
                    b.vx += Math.cos(angle) * force;
                    b.vy += Math.sin(angle) * force;
                }

                if (!b.isSleeping) {
                    b.vy += gravity / PHYSICS_SUBSTEPS;
                    b.vx *= Math.pow(friction, 1 / PHYSICS_SUBSTEPS);
                    b.vy *= Math.pow(friction, 1 / PHYSICS_SUBSTEPS);
                    b.x += b.vx / PHYSICS_SUBSTEPS;
                    b.y += b.vy / PHYSICS_SUBSTEPS;
                    b.vRotation = b.vx * 0.2;
                    b.rotation += b.vRotation / PHYSICS_SUBSTEPS;
                }

                const hw = b.width / 2;
                const hh = b.height / 2;

                if (b.x < leftBound + hw) { b.x = leftBound + hw; b.vx *= -wallBounce; b.isSleeping = false; }
                if (b.x > rightBound - hw) { b.x = rightBound - hw; b.vx *= -wallBounce; b.isSleeping = false; }

                if (b.y > ch - hh) {
                    b.y = ch - hh;
                    if (Math.abs(b.vy) > 2) {
                        b.isSleeping = false;
                        b.vy *= -floorBounce;
                    } else {
                        b.vy = 0;
                        if (Math.abs(b.vx) < sleepThreshold) { b.vx = 0; b.isSleeping = true; }
                    }
                    b.vx *= 0.9;
                }

                for (let j = i + 1; j < balls.length; j++) {
                    const b2 = balls[j];
                    const dx = b2.x - b.x;
                    const dy = b2.y - b.y;
                    const distSq = dx * dx + dy * dy;
                    const minDist = (b.width + b2.width) / 2.05;
                    const minDistSq = minDist * minDist;

                    if (distSq < minDistSq && distSq > 0) {
                        const dist = Math.sqrt(distSq);
                        const overlap = (minDist - dist);
                        const nx = dx / dist;
                        const ny = dy / dist;
                        const corrX = nx * overlap * positionDamping;
                        const corrY = ny * overlap * positionDamping;
                        b.x -= corrX; b.y -= corrY;
                        b2.x += corrX; b2.y += corrY;

                        const relVx = b2.vx - b.vx;
                        const relVy = b2.vy - b.vy;
                        const velAlongNormal = relVx * nx + relVy * ny;

                        if (velAlongNormal < -0.01) {
                            b.isSleeping = false;
                            b2.isSleeping = false;
                            const impulse = -(1.3 * velAlongNormal);
                            b.vx -= impulse * 0.5 * nx;
                            b.vy -= impulse * 0.5 * ny;
                            b2.vx += impulse * 0.5 * nx;
                            b2.vy += impulse * 0.5 * ny;
                        }
                    }
                }
            }
        }

        for (let i = 0; i < balls.length; i++) {
            const b = balls[i];
            if (b.el) {
                b.el.style.transform = `translate3d(${b.x - b.width / 2}px, ${b.y - b.height / 2}px, 0) rotate(${b.rotation}deg)`;
                b.el.style.opacity = '1';
            }
        }
        rafRef.current = requestAnimationFrame(update);
    }, [balls, isInView]);

    useEffect(() => {
        rafRef.current = requestAnimationFrame(update);
        return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
    }, [update]);

    return (
        <>
            {/* Desktop Section - Hidden on Mobile */}
            <section
                ref={containerRef}
                onClick={triggerPulse}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                className="hidden md:flex relative w-full h-[800px] bg-[#050505] overflow-hidden flex-col justify-end items-center border-t border-white/5 cursor-crosshair"
            >
                <div className="absolute inset-x-0 top-20 text-center pointer-events-none">
                    <span className="bg-red-600 text-white px-5 py-3 text-[10px] tracking-[0.8em] uppercase font-bold">Explore Services</span>
                </div>

                <div className="absolute inset-0 pointer-events-none z-10">
                    {balls.map((ball) => (
                        <BouncingCircle key={ball.id} ref={(el) => { ball.el = el; }} label={ball.label} />
                    ))}
                </div>
            </section>

            {/* Mobile Section - Hidden on Desktop */}
            <div className="block md:hidden">
                <div className="w-full bg-[#050505] pt-20 px-6 text-center">
                     <span className="bg-red-600 text-white px-5 py-3 text-[10px] tracking-[0.8em] uppercase font-bold">Explore Services</span>
                </div>
                <MobileServicesList />
            </div>
        </>
    );
};
