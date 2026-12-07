
import React, { useState } from 'react';

interface DiffViewerProps {
  figmaImage: string;
  actualImage: string;
  diffImage: string;
}

type ViewMode = 'side-by-side' | 'overlay' | 'slider' | 'diff';

export const DiffViewer: React.FC<DiffViewerProps> = ({ figmaImage, actualImage, diffImage }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('slider');
  const [sliderPos, setSliderPos] = useState(50);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSliderPos(Number(e.target.value));
  };

  const renderView = () => {
    switch (viewMode) {
      case 'side-by-side':
        return (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-2">Design Specs</span>
              <div className="rounded-[1.5rem] overflow-hidden border border-gray-800 shadow-2xl bg-dark-900 h-[600px] flex items-center justify-center p-4">
                <img src={figmaImage} className="max-w-full max-h-full object-contain" alt="Figma Design" />
              </div>
            </div>
            <div className="space-y-2">
              <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-2">Build Output</span>
              <div className="rounded-[1.5rem] overflow-hidden border border-gray-800 shadow-2xl bg-dark-900 h-[600px] flex items-center justify-center p-4">
                <img src={actualImage} className="max-w-full max-h-full object-contain" alt="App Screenshot" />
              </div>
            </div>
          </div>
        );
      case 'overlay':
        return (
          <div className="relative h-[600px] w-full rounded-[1.5rem] overflow-hidden bg-dark-900 border border-gray-800 shadow-2xl flex items-center justify-center p-4">
            <img src={figmaImage} className="max-w-full max-h-full object-contain opacity-40 absolute" alt="Figma Design" />
            <img src={actualImage} className="max-w-full max-h-full object-contain opacity-60 mix-blend-screen absolute" alt="App Screenshot" />
            <div className="absolute top-4 right-4 bg-dark-800/90 backdrop-blur px-3 py-1.5 rounded-full text-[10px] font-black text-indigo-400 uppercase border border-indigo-500/20 shadow-xl">
              Blended Overlay
            </div>
          </div>
        );
      case 'diff':
        return (
          <div className="relative h-[600px] w-full rounded-[1.5rem] overflow-hidden bg-dark-950 border border-gray-800 shadow-2xl flex items-center justify-center p-4">
            <img src={diffImage} className="max-w-full max-h-full object-contain" alt="Difference Map" />
            <div className="absolute top-4 right-4 bg-red-600/90 backdrop-blur px-3 py-1.5 rounded-full text-[10px] font-black text-white uppercase shadow-xl">
              Mismatched Pixels (Red)
            </div>
          </div>
        );
      case 'slider':
      default:
        return (
          <div className="relative h-[600px] w-full rounded-[1.5rem] overflow-hidden bg-dark-900 border border-gray-800 shadow-2xl group flex items-center justify-center">
            {/* Base Image (Design) */}
            <div className="absolute inset-0 flex items-center justify-center p-4">
               <img src={figmaImage} className="max-w-full max-h-full object-contain" alt="Figma" />
            </div>
            {/* Top Image (Implementation) clipped by slider */}
            <div 
              className="absolute inset-0 overflow-hidden border-r border-indigo-500/50 z-10"
              style={{ width: `${sliderPos}%` }}
            >
              <div className="absolute inset-0 flex items-center justify-center p-4" style={{ width: `${100 / (sliderPos / 100)}%` }}>
                 <img src={actualImage} className="max-w-full max-h-full object-contain" alt="Actual" />
              </div>
            </div>
            {/* Slider Control */}
            <input
              type="range"
              min="0"
              max="100"
              value={sliderPos}
              onChange={handleSliderChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
            />
            {/* Visual Handle */}
            <div 
              className="absolute top-0 bottom-0 w-px bg-indigo-500/50 z-10 pointer-events-none"
              style={{ left: `${sliderPos}%` }}
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-dark-900 border-2 border-indigo-500 rounded-full flex items-center justify-center shadow-2xl group-active:scale-125 transition-transform">
                <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M8 7l-4 4m0 0l4 4m-4-4h16m0 0l-4-4m4 4l-4 4" />
                </svg>
              </div>
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[9px] font-black px-3 py-1.5 rounded-full whitespace-nowrap shadow-2xl uppercase tracking-[0.15em] opacity-80 group-hover:opacity-100 transition-opacity">
                Slide to compare
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex bg-dark-900 p-1 rounded-2xl w-fit border border-gray-800 shadow-xl">
        {(['slider', 'side-by-side', 'overlay', 'diff'] as ViewMode[]).map((mode) => (
          <button
            key={mode}
            onClick={() => setViewMode(mode)}
            className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
              viewMode === mode 
                ? 'bg-dark-800 text-indigo-400 shadow-lg border border-gray-700' 
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {mode.replace('-', ' ')}
          </button>
        ))}
      </div>
      
      {renderView()}
    </div>
  );
};
