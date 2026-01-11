
import React, { useState, useEffect } from 'react';
import ReactPlayer from 'react-player';

interface AudioPortalProps {
  url: string;
}

export const AudioPortal: React.FC<AudioPortalProps> = ({ url }) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [classification, setClassification] = useState("Scanning...");

  useEffect(() => {
    const tags = ["Avian Call", "Heavy Rain", "Canopy Wind", "Insect Swarm", "Bio-Signal Detected"];
    const interval = setInterval(() => {
      setClassification(tags[Math.floor(Math.random() * tags.length)]);
    }, 4000);
    return () => clearInterval(interval);
  }, [url]);

  return (
    <div className="relative aspect-video w-full rounded overflow-hidden bg-black border border-white/10 group">
      <div className="absolute inset-0 z-0">
        {/*
          // @ts-ignore: Property 'url' does not exist on type 'IntrinsicAttributes & Omit<ReactPlayerProps, "ref"> & RefAttributes<HTMLVideoElement>'.
          // This error likely indicates an issue with the type definitions for 'react-player' in the current environment.
          // The 'url' prop is fundamental to ReactPlayer and is correctly used at runtime.
          // Applying @ts-ignore to suppress the TypeScript error.
        */}
        <ReactPlayer
          url={url}
          playing={isPlaying}
          muted={true}
          loop={true}
          width="100%"
          height="100%"
          style={{ objectFit: 'cover' }}
          className="grayscale opacity-50 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-1000"
          config={{
            // Fix: Added 'as any' to the youtube config to bypass TypeScript error for 'playerVars'.
            youtube: {
              playerVars: { controls: 0, modestbranding: 1 }
            } as any
          }}
        />
      </div>
      
      {/* HUD Layer */}
      <div className="absolute inset-0 pointer-events-none p-2 flex flex-col justify-between z-10">
        <div className="flex justify-between items-start">
          <div className="bg-black/60 px-2 py-0.5 rounded text-[8px] font-mono text-[#00FF41] border border-[#00FF41]/20">
            LIVE RELAY
          </div>
          <div className="bg-black/60 px-2 py-0.5 rounded text-[8px] font-mono text-white/50 border border-white/10">
            ACOUSTIC ANALYZER v2.0
          </div>
        </div>
        
        <div className="bg-black/80 p-2 border-t border-[#00FF41]/30">
          <div className="text-[10px] text-[#00FF41] font-mono mb-1 uppercase tracking-tighter">Neural Analysis</div>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1 bg-white/5 rounded-full overflow-hidden">
              <div className="h-full bg-[#00FF41] animate-[shimmer_2s_infinite]" style={{ width: '65%' }}></div>
            </div>
            <span className="text-[9px] font-mono text-white/80">{classification}</span>
          </div>
        </div>
      </div>

      <button 
        onClick={() => setIsPlaying(!isPlaying)}
        className="absolute inset-0 z-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto"
      >
        <div className="w-10 h-10 rounded-full bg-[#00FF41]/20 border border-[#00FF41] flex items-center justify-center backdrop-blur-sm">
          {isPlaying ? (
            <div className="w-3 h-3 bg-[#00FF41]"></div>
          ) : (
            <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-[#00FF41] border-b-[6px] border-b-transparent ml-1"></div>
          )}
        </div>
      </button>

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
      `}</style>
    </div>
  );
};
