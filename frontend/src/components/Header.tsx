import React, { useEffect, useState } from 'react';
import { ShieldCheck, Cpu, Moon, Sun, Activity, Sparkles } from 'lucide-react';

interface HeaderProps {
  modelVersion?: string;
  activeThreshold?: number;
}

export const Header: React.FC<HeaderProps> = ({
  modelVersion = 'XGB-RA-1.0',
  activeThreshold = 0.350758,
}) => {
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    fetch('/openapi.json')
      .then((res) => {
        setApiOnline(res.ok);
      })
      .catch(() => {
        setApiOnline(false);
      });
  }, []);

  const toggleTheme = () => {
    setIsDark(!isDark);
  };

  return (
    <header className="border-b border-slate-800/90 bg-[#090d16]/90 backdrop-blur-xl sticky top-0 z-50 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Left: Branding & Research Tag */}
        <div className="flex items-center space-x-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 ring-1 ring-cyan-400/30 shrink-0">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
                Credit Ledger <span className="text-cyan-400 font-semibold">Intelligence</span>
              </h1>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950/90 text-cyan-300 border border-cyan-700/60 font-semibold tracking-wider">
                TY RESEARCH
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Reliability-Aware Adaptive Decision Routing System for Explainable Credit Risk
            </p>
          </div>
        </div>

        {/* Right: Telemetry Indicators & Controls */}
        <div className="flex items-center space-x-2 sm:space-x-3 text-xs">
          {/* Active Model Identifier */}
          <div className="hidden md:flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-300 font-mono shadow-inner">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-[11px]">Model: {modelVersion}</span>
          </div>

          {/* Active Calibrated Threshold */}
          <div className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-300 font-mono shadow-inner">
            <span className="text-slate-400 text-[11px]">τ:</span>
            <span className="text-amber-400 font-semibold text-[11px]">{activeThreshold.toFixed(4)}</span>
          </div>

          {/* Live Service Status Indicator */}
          <div className="flex items-center space-x-2 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 shadow-inner">
            <span className="relative flex h-2 w-2">
              {apiOnline === true && (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </>
              )}
              {apiOnline === false && <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>}
              {apiOnline === null && <span className="relative inline-flex rounded-full h-2 w-2 bg-slate-500"></span>}
            </span>
            <span className="font-mono text-[11px] text-slate-300">
              {apiOnline === true ? 'API Live' : apiOnline === false ? 'API Offline' : 'Connecting...'}
            </span>
          </div>

          {/* Theme Switcher Button */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle visual theme"
            className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            {isDark ? <Moon className="w-4 h-4 text-cyan-400" /> : <Sun className="w-4 h-4 text-amber-400" />}
          </button>
        </div>
      </div>
    </header>
  );
};
