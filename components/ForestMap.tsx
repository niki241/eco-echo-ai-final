
import React, { useMemo } from 'react';
import { LocationContext } from '../types.ts';

interface ForestMapProps {
  location: LocationContext;
}

export const ForestMap: React.FC<ForestMapProps> = ({ location }) => {
  const grid = useMemo(() => {
    const items = [];
    const size = 12;
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        if (Math.random() > location.density) continue;
        
        items.push({
          id: `${i}-${j}`,
          x: (i - size / 2) * 50,
          y: (j - size / 2) * 40,
          h: 20 + Math.random() * 80,
          health: Math.random()
        });
      }
    }
    return items;
  }, [location.name, location.density]);

  return (
    <svg width="1000" height="800" viewBox="-500 -400 1000 800" className="opacity-80 transition-all duration-1000">
      <g transform="translate(0, 100) scale(1, 0.5)">
        {Array.from({ length: 21 }).map((_, i) => (
          <line key={`v-${i}`} x1={-500} y1={(i - 10) * 50} x2={500} y2={(i - 10) * 50} stroke={location.primaryColor} strokeWidth="0.5" className="opacity-10" />
        ))}
        {Array.from({ length: 21 }).map((_, i) => (
          <line key={`h-${i}`} x1={(i - 10) * 50} y1={-500} x2={(i - 10) * 50} y2={500} stroke={location.primaryColor} strokeWidth="0.5" className="opacity-10" />
        ))}
      </g>

      {grid.map((item) => {
        const color = item.health > 0.8 ? location.primaryColor : item.health > 0.4 ? `${location.primaryColor}cc` : '#FBBF24';
        return (
          <g key={item.id} transform={`translate(${item.x}, ${item.y + 100})`}>
            <circle r="4" fill={color} className="opacity-20" />
            
            <rect 
              x="-1" 
              y={-item.h} 
              width="2" 
              height={item.h} 
              fill={`url(#trunkGradient-${location.name})`}
              className="opacity-60"
            />
            
            <path 
              d={`M0 ${-item.h - 15} L10 ${-item.h + 5} L-10 ${-item.h + 5} Z`}
              fill={color}
              fillOpacity="0.15"
              stroke={color}
              strokeWidth="0.5"
              strokeOpacity="0.4"
            />

            <circle cx="0" cy={-item.h - 20} r="1" fill="#fff" className="animate-pulse" />
          </g>
        );
      })}

      <defs>
        <linearGradient id={`trunkGradient-${location.name}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={location.primaryColor} stopOpacity="0.8" />
          <stop offset="100%" stopColor={location.primaryColor} stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
};
