
import React, { useMemo } from 'react';

interface EchoWaveProps {
  color: string;
}

export const EchoWave: React.FC<EchoWaveProps> = ({ color }) => {
  const bars = useMemo(() => Array.from({ length: 15 }), []);

  return (
    <div className="flex items-end justify-center gap-1.5 h-full w-full">
      {bars.map((_, i) => (
        <div
          key={i}
          className="w-1 rounded-full animate-wave"
          style={{
            backgroundColor: color,
            boxShadow: `0 0 10px ${color}`,
            animationDelay: `${i * 0.1}s`,
            animationDuration: `${0.8 + Math.random()}s`,
            height: '20%'
          }}
        />
      ))}
      <style>{`
        @keyframes wave {
          0%, 100% { height: 20%; opacity: 0.3; }
          50% { height: 100%; opacity: 1; }
        }
        .animate-wave {
          animation-name: wave;
          animation-iteration-count: infinite;
          animation-timing-function: ease-in-out;
        }
      `}</style>
    </div>
  );
};
