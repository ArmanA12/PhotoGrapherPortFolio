import React, { useRef, useState, useEffect } from 'react';
import { motion, useSpring, useMotionValue } from 'motion/react';

interface MagneticButtonProps {
    children: React.ReactNode;
    className?: string;
    onClick?: () => void;
    disabled?: boolean;
    type?: "button" | "submit" | "reset";
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({ 
    children, 
    className = "",
    onClick,
    disabled = false,
    type = "button"
}) => {
    const ref = useRef<HTMLButtonElement>(null);
    const [isHovered, setIsHovered] = useState(false);
    
    // Core motion values for the magnetic pull
    const x = useMotionValue(0);
    const y = useMotionValue(0);

    // Add spring physics for snappy return
    const springConfig = { damping: 15, stiffness: 150, mass: 0.1 };
    const springX = useSpring(x, springConfig);
    const springY = useSpring(y, springConfig);

    const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
        if (!ref.current || disabled) return;
        
        const rect = ref.current.getBoundingClientRect();
        
        // Calculate distance from center of button
        const hx = rect.left + rect.width / 2;
        const hy = rect.top + rect.height / 2;
        
        // Calculate the pull distance (adjust the divisor to change magnetic strength)
        // Smaller divisor = stronger pull
        const distanceX = (e.clientX - hx) / 3;
        const distanceY = (e.clientY - hy) / 3;
        
        x.set(distanceX);
        y.set(distanceY);
    };

    const handleMouseLeave = () => {
        setIsHovered(false);
        // Reset to center
        x.set(0);
        y.set(0);
    };

    const handleMouseEnter = () => {
        if(disabled) return;
        setIsHovered(true);
    };

    return (
        <motion.button
            ref={ref}
            type={type}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            onMouseEnter={handleMouseEnter}
            onClick={onClick}
            disabled={disabled}
            className={`relative ${className}`}
            style={{
                x: springX,
                y: springY,
            }}
            whileTap={!disabled ? { scale: 0.95 } : undefined}
            transition={{ type: "spring", stiffness: 400, damping: 10 }}
        >
            {/* We apply a slight counter-movement to the text inside for parallax effect */}
            <motion.div
                style={{
                  x: useSpring(useMotionValue(isHovered ? x.get() / 2 : 0), springConfig),
                  y: useSpring(useMotionValue(isHovered ? y.get() / 2 : 0), springConfig)
                }}
            >
              {children}
            </motion.div>
        </motion.button>
    );
};
