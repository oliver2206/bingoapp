import React from 'react';

interface PatternMiniGridProps {
  coords: [number, number][];
  active?: boolean;
  size?: 'sm' | 'md';
}

export const PatternMiniGrid: React.FC<PatternMiniGridProps> = ({
  coords,
  active = false,
  size = 'sm',
}) => {
  const coordSet = new Set(coords.map(([r, c]) => `${r}-${c}`));
  const cellSize = size === 'sm' ? 'w-1 h-1' : 'w-2 h-2';
  const gap = size === 'sm' ? 'gap-[1.5px]' : 'gap-0.5';

  return (
    <div
      className={`inline-grid grid-cols-5 ${gap} shrink-0`}
      aria-hidden="true"
    >
      {Array.from({ length: 5 }, (_, r) =>
        Array.from({ length: 5 }, (_, c) => {
          const hit = coordSet.has(`${r}-${c}`);
          return (
            <span
              key={`${r}-${c}`}
              className={`${cellSize} rounded-[1px] ${
                hit
                  ? active
                    ? 'bg-[#0F5132]'
                    : 'bg-[#0F5132]/75'
                  : active
                  ? 'bg-stone-200'
                  : 'bg-stone-300/70'
              }`}
            />
          );
        })
      )}
    </div>
  );
};
