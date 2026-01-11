
import React from 'react';
import { Observation } from '../types.ts';

interface RangerLogProps {
  observations: Observation[];
  color?: string;
  onValidate: (id: string) => void;
}

export const RangerLog: React.FC<RangerLogProps> = ({ observations, color = "#00FF41", onValidate }) => {
  return (
    <aside className="w-96 glass-morphism border-l border-white/10 flex flex-col z-50">
      <div className="h-16 flex items-center px-6 border-b border-white/10 bg-black/20">
        <h2 className="text-sm font-bold tracking-widest flex items-center gap-2 transition-colors duration-1000 uppercase" style={{ color }}>
          <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: color }}></span>
          Eco Ranger Log
        </h2>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6 space-y-8 ranger-log">
        {observations.length === 0 && (
          <div className="text-white/20 font-mono text-xs animate-pulse">
            INITIALIZING NEURAL LINK...
            <br/>CALIBRATING SESSION MEMORY...
          </div>
        )}
        
        {observations.map((obs) => {
          const isCritical = obs.data.threat_level > 70;
          const statusColor = isCritical ? '#ef4444' : obs.data.threat_level > 40 ? '#fbbf24' : color;
          const isRare = obs.data.is_rare_bird_sound;

          return (
            <div key={obs.id} className="group animate-[fadeIn_0.5s_ease-out] border-l-2 pl-4 transition-colors duration-300" style={{ borderColor: `${statusColor}40` }}>
              <div className="flex justify-between items-center mb-2">
                <span className="text-[10px] font-mono opacity-60" style={{ color: statusColor }}>
                  [{obs.timestamp}] {obs.data.sound_category.toUpperCase()}
                </span>
                <div className="h-[1px] flex-1 mx-3 bg-white/5"></div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-mono text-white/90 uppercase tracking-tight flex items-center gap-2">
                  <span className="opacity-40">&gt;</span>
                  {obs.data.raw_observation}
                  {isRare && !obs.validated && (
                    <span className="px-1.5 py-0.5 bg-yellow-400/20 text-yellow-400 text-[8px] font-bold rounded animate-pulse">BOUNTY</span>
                  )}
                </div>
                
                <div className="p-2 bg-black/30 rounded border border-white/5 font-mono text-[10px] text-white/70">
                  <div className="text-[9px] opacity-40 mb-1">STRATEGY:</div>
                  <div className="text-cyan-400 font-bold">{obs.data.intervention_strategy}</div>
                </div>

                {isRare && !obs.validated && (
                  <button 
                    onClick={() => onValidate(obs.id)}
                    className="w-full py-2 bg-yellow-400/10 hover:bg-yellow-400/20 border border-yellow-400/30 text-yellow-400 text-[10px] font-bold tracking-widest rounded transition-all"
                  >
                    VALIDATE RARE CALL (+50 EC)
                  </button>
                )}

                {obs.validated && (
                  <div className="text-[9px] font-mono text-[#00FF41]/60 flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                    CITIZEN VALIDATED (+50 EC EARNED)
                  </div>
                )}

                <div className="text-[10px] italic font-serif leading-relaxed text-slate-400 opacity-80 pl-2 border-l border-white/10">
                  "{obs.data.biodiversity_impact}"
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="p-4 border-t border-white/10 bg-black/40 text-[10px] font-mono text-white/30">
        <div className="flex justify-between mb-1">
          <span>SYSTEM LOAD:</span>
          <span className="text-[#00FF41]">OPTIMAL</span>
        </div>
        <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
          <div className="w-[62%] h-full bg-[#00FF41]"></div>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="animate-pulse">_</span>
          <span>CITIZEN RANGER NETWORK ACTIVE</span>
        </div>
      </div>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </aside>
  );
};
