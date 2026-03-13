import React, { useEffect, useRef, useState, useCallback } from 'react';

interface Particle {
    x: number;
    y: number;
    baseX: number;
    baseY: number;
    size: number;
    density: number;
    color: string;
}

export const StardustSection: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const mouseRef = useRef({ x: -1000, y: -1000, radius: 100 });
    const [cursorPos, setCursorPos] = useState({ x: -100, y: -100 });
    const [isVisible, setIsVisible] = useState(false);

    const initParticles = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        const width = canvas.width;
        const height = canvas.height;

        // Clear and draw text to sample pixels
        ctx.fillStyle = 'white';
        
        // Dynamically find the perfect font size to fill ~92% of the width
        let fontSize = 100;
        ctx.font = `900 ${fontSize}px Inter, system-ui, sans-serif`;
        const metrics = ctx.measureText('VENSTYLER');
        const textWidth = metrics.width;
        fontSize = (width * 0.92 / textWidth) * fontSize;
        
        // Cap font size based on height to prevent vertical overflow
        const maxHeight = height * 0.8;
        if (fontSize > maxHeight) fontSize = maxHeight;

        ctx.font = `900 ${fontSize}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('VENSTYLER', width / 2, height / 2);

        const textCoordinates = ctx.getImageData(0, 0, width, height);
        particlesRef.current = [];

        // Sample pixels based on screen size for performance
        // Larger screens get a slightly larger gap to keep particle count sane
        const gap = width > 1200 ? 3 : 2;
        
        for (let y = 0; y < textCoordinates.height; y += gap) {
            for (let x = 0; x < textCoordinates.width; x += gap) {
                if (textCoordinates.data[(y * 4 * textCoordinates.width) + (x * 4) + 3] > 128) {
                    particlesRef.current.push({
                        x: Math.random() * width,
                        y: Math.random() * height,
                        baseX: x,
                        baseY: y,
                        size: Math.random() * 1.5 + 0.5,
                        density: (Math.random() * 20) + 1,
                        color: '#DC2626' // Red
                    });
                }
            }
        }
    }, []);

    useEffect(() => {
        const handleResize = () => {
            if (!containerRef.current || !canvasRef.current) return;
            canvasRef.current.width = containerRef.current.offsetWidth;
            canvasRef.current.height = containerRef.current.offsetHeight;
            initParticles();
        };

        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [initParticles]);

    useEffect(() => {
        if (!containerRef.current) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    initParticles();
                } else {
                    setIsVisible(false);
                }
            },
            { threshold: 0.1 }
        );

        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, [initParticles]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !isVisible) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;

        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            const particles = particlesRef.current;
            const mouse = mouseRef.current;

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];

                // Mouse interaction - scattering
                const dx = mouse.x - p.x;
                const dy = mouse.y - p.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance < mouse.radius) {
                    const force = (mouse.radius - distance) / mouse.radius;
                    const forceDirectionX = dx / distance;
                    const forceDirectionY = dy / distance;
                    const directionX = forceDirectionX * force * p.density;
                    const directionY = forceDirectionY * force * p.density;
                    
                    p.x -= directionX;
                    p.y -= directionY;
                } else {
                    // Back to base position with slight organic lag
                    const dxBase = p.x - p.baseX;
                    const dyBase = p.y - p.baseY;
                    p.x -= dxBase / 12;
                    p.y -= dyBase / 12;
                }

                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.closePath();
                ctx.fill();
            }

            animationFrameId = requestAnimationFrame(animate);
        };

        animate();
        return () => cancelAnimationFrame(animationFrameId);
    }, [isVisible]);

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!canvasRef.current) return;
        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        mouseRef.current = {
            ...mouseRef.current,
            x: x,
            y: y
        };
        setCursorPos({ x, y });
    };

    const handleMouseLeave = () => {
        mouseRef.current = { ...mouseRef.current, x: -1000, y: -1000 };
        setCursorPos({ x: -100, y: -100 });
    };

    return (
        <section
            ref={containerRef}
            className="w-full min-h-[400px] h-[60vh] bg-[#050505] flex items-center justify-center overflow-hidden cursor-none border-t border-white/5 relative"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
        >
            <canvas ref={canvasRef} className="block w-full h-full" />


            {/* Custom Cursor for Stardust */}
            <div
                className="absolute w-8 h-8 rounded-full border border-red-500/50 pointer-events-none z-50 mix-blend-screen transition-transform duration-75"
                style={{
                    left: `${cursorPos.x}px`,
                    top: `${cursorPos.y}px`,
                    transform: 'translate(-50%, -50%)',
                    display: cursorPos.x > 0 ? 'block' : 'none'
                }}
            />
        </section>
    );
};
