import React from 'react';
import { cn } from '@/src/lib/utils';

interface LogoProps {
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ className }) => {
  return (
    <div className={cn("flex items-end gap-2", className)}>
      <div className="relative group mb-1">
        {/* Orange Speech Bubble with "Wow!" - Scaled down */}
        <div className="w-[50px] h-[38px] bg-brand-orange rounded-xl flex items-center justify-center relative shadow-[0_5px_15px_rgba(255,99,33,0.3)] transition-all duration-500 group-hover:scale-105">
          <span className="text-white font-serif font-bold italic text-sm tracking-tight drop-shadow-sm">Wow!</span>
          {/* Bubble tail */}
          <div className="absolute -bottom-1.5 left-[25%] w-3 h-3 bg-brand-orange transform rotate-45 rounded-sm"></div>
        </div>
      </div>
      <h1 className="text-2xl font-serif font-bold italic tracking-tighter text-brand-ink ml-1">
        chattable<span className="text-brand-orange">.</span>
      </h1>
    </div>
  );
};
