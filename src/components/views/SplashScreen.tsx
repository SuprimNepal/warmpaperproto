import React from 'react';
import { useApp } from '../../context/AppContext';
import { ArrowRight, Sparkles } from 'lucide-react';

export const SplashScreen: React.FC = () => {
  const { setCurrentView } = useApp();

  return (
    <div
      onClick={() => setCurrentView('home')}
      className="min-h-screen w-full bg-[#FAF6F0] flex flex-col items-center justify-between p-8 select-none cursor-pointer relative overflow-hidden"
    >
      {/* Decorative Warm Leaves / Organic background flourishes */}
      <div className="absolute top-0 left-0 w-48 h-48 bg-gradient-to-br from-[#E8F5E9]/40 to-transparent rounded-full blur-2xl pointer-events-none -translate-x-12 -translate-y-12"></div>
      <div className="absolute bottom-0 right-0 w-64 h-64 bg-gradient-to-tl from-[#FEF6E8]/80 to-transparent rounded-full blur-2xl pointer-events-none translate-x-16 translate-y-16"></div>

      {/* Top spacing */}
      <div className="w-full flex justify-between items-center text-xs text-[#9C9184] font-medium pt-2">
        <span>9:41</span>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#2D261E]/80"></div>
          <div className="w-2 h-2.5 rounded-sm bg-[#2D261E]/80"></div>
        </div>
      </div>

      {/* Center Branding & Logo */}
      <div className="flex flex-col items-center text-center my-auto max-w-sm">
        {/* Warm Paper Document Icon with Golden Accent */}
        <div className="relative mb-6">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-[#F5A623] to-[#EAA023] warm-shadow-lg flex items-center justify-center text-white relative z-10 transform hover:scale-105 transition-transform">
            {/* Inner folded paper document graphic */}
            <div className="w-14 h-16 bg-white rounded-lg shadow-sm flex flex-col p-2.5 justify-between relative overflow-hidden">
              <div className="w-6 h-1.5 bg-[#2D261E] rounded-full"></div>
              <div className="w-8 h-1.5 bg-[#F5A623] rounded-full"></div>
              <div className="w-5 h-1.5 bg-[#EBE4D8] rounded-full"></div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-[#F5A623]/20 rounded-full"></div>
            </div>
          </div>
          {/* Subtle Glow */}
          <div className="absolute inset-0 bg-[#F5A623]/30 rounded-3xl blur-xl -z-10"></div>
        </div>

        <h1 className="text-3xl font-extrabold text-[#2D261E] tracking-tight mb-2">
          Warm Paper
        </h1>
        <p className="text-sm font-semibold text-[#6E6559] tracking-wider uppercase mb-8">
          View • Edit • Convert • More
        </p>

        {/* Tactile Folder & Document Graphic */}
        <div className="relative w-44 h-36 mb-6">
          {/* Manila folder */}
          <div className="absolute inset-x-2 bottom-0 h-28 bg-[#F2EDE4] rounded-2xl border border-[#EBE4D8] warm-shadow-md"></div>
          {/* White sheet protruding */}
          <div className="absolute left-6 right-6 bottom-4 h-28 bg-white rounded-xl border border-[#EBE4D8] warm-shadow-sm transform -rotate-3 p-3 flex flex-col gap-1.5">
            <div className="w-10 h-1.5 bg-[#E53935] rounded-full"></div>
            <div className="w-full h-1 bg-[#F3EDE4] rounded-full"></div>
            <div className="w-4/5 h-1 bg-[#F3EDE4] rounded-full"></div>
            <div className="w-3/5 h-1 bg-[#F3EDE4] rounded-full"></div>
          </div>
          {/* Golden accent sheet */}
          <div className="absolute left-10 right-3 bottom-2 h-26 bg-[#FEF6E8] rounded-xl border border-[#F5A623]/30 warm-shadow-sm transform rotate-4 p-3 flex flex-col gap-1.5">
            <div className="w-8 h-1.5 bg-[#F5A623] rounded-full"></div>
            <div className="w-3/4 h-1 bg-[#F5A623]/30 rounded-full"></div>
          </div>
        </div>

        <p className="text-sm text-[#6E6559] font-medium max-w-[240px] leading-snug">
          Your All-in-One Document Productivity & Blueprint App
        </p>
      </div>

      {/* Bottom Progress Indicator */}
      <div className="w-full max-w-xs flex flex-col items-center gap-3 pb-6">
        <div className="w-48 h-2 bg-[#EBE4D8] rounded-full overflow-hidden p-0.5">
          <div className="w-3/5 h-full bg-[#F5A623] rounded-full animate-pulse"></div>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6E6559]">
          <span>Loading...</span>
          <span className="text-[10px] text-[#9C9184]">(Tap anywhere to enter)</span>
        </div>
      </div>
    </div>
  );
};

