import React from 'react';
import { ArrowRight } from 'lucide-react';

export const RedFooter = () => {
    return (
        <div className="w-full bg-[#050505] py-12 px-6 flex justify-center">
            <div className="w-[90%] bg-red-600 rounded-full py-1 px-2 flex items-center  justify-between shadow-2xl shadow-red-600/20 group cursor-pointer transition-transform active:scale-[0.99]">
                <div className="text-white text-[10px] ml-10 md:text-sm font-black tracking-[0.2em] uppercase">
                    All rights reserved © {new Date().getFullYear()}
                </div>

                <div className="flex items-center gap-6">
                    <span className="text-white/80  text-[10px] tracking-[0.2em] uppercase font-bold hidden md:block opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                        Connnect Now
                    </span>
                    <div className="w-28 h-28 rounded-full  flex items-center justify-center text-white transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:-rotate-45 bg-red-700 relative overflow-hidden">
                        {/* Vercel Texture Background */}
                        <div
                            className="absolute inset-0 z-0 opacity-[0.2] pointer-events-none mix-blend-overlay"
                            style={{
                                backgroundImage: `url("https://grainy-gradients.vercel.app/noise.svg")`,
                                backgroundSize: '100px',
                            }}
                        />
                        <div className="relative z-10 flex items-center  justify-center">
                            <ArrowRight size={72} strokeWidth={1} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
