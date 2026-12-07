
import React from 'react';

interface HeaderProps {
  onReset: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onReset }) => {
  return (
    <header className="bg-dark-900 border-b border-gray-800 sticky top-0 z-50 shadow-lg backdrop-blur-md bg-dark-900/80">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={onReset}>
          <div className="bg-indigo-600 p-2 rounded-lg group-hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-900/20">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-black text-gray-100">DesignDiff <span className="text-indigo-400">Pro</span></h1>
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest leading-tight">Dark Edition Auditor</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={onReset}
            className="text-sm font-bold text-gray-400 hover:text-indigo-400 transition-all px-3 py-2 rounded-lg hover:bg-dark-800"
          >
            Start Over
          </button>
          <a 
            href="https://ai.google.dev/gemini-api/docs/billing" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-[10px] font-black uppercase tracking-widest bg-dark-800 text-gray-400 px-4 py-2 rounded-full border border-gray-700 hover:border-gray-500 hover:text-gray-200 transition-all"
          >
            Billing
          </a>
        </div>
      </div>
    </header>
  );
};
