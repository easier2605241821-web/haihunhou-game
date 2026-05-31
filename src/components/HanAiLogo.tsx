import React from 'react';

interface HanAiLogoProps {
  className?: string;
  size?: number;
}

export default function HanAiLogo({ className = '', size = 48 }: HanAiLogoProps) {
  return (
    <div 
      className={`relative flex items-center justify-center select-none shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Outer spinning digital cyber ring */}
      <div className="absolute inset-0 rounded-full border border-dashed border-amber-500/40 animate-[spin_40s_linear_infinite]" />
      
      {/* Background Holographic Glow */}
      <div className="absolute inset-0.5 rounded-full bg-radial-gradient from-amber-505/20 to-transparent blur-[2px] animate-pulse" />

      {/* Main Image Avatar */}
      <div className="absolute inset-1 rounded-full overflow-hidden border border-[#c9a96e]/60 shadow-[0_0_8px_rgba(201,169,110,0.4)]">
        <img 
          src="/time_manager.png" 
          alt="时空管理者" 
          className="w-full h-full object-cover"
        />
      </div>

      {/* Cyber pulse ring overlay */}
      <span className="absolute inset-2 border border-[#10b981]/30 rounded-full animate-ping opacity-60 pointer-events-none" />
    </div>
  );
}
