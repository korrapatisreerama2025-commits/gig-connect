import React, { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  height?: number;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeUrl,
  afterUrl,
  beforeLabel = 'Before',
  afterLabel = 'After',
  height = 240,
}) => {
  const [percent, setPercent] = useState(50);

  return (
    <div className="space-y-2">
      <div
        className="relative w-full select-none overflow-hidden rounded-xl border border-stone-200 bg-stone-100"
        style={{ height }}
      >
        <img
          src={afterUrl}
          alt={afterLabel}
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
        />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - percent}% 0 0)` }}
        >
          <img
            src={beforeUrl}
            alt={beforeLabel}
            className="h-full w-full object-cover"
            draggable={false}
          />
        </div>

        {/* Vertical divider & handle */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow"
          style={{ left: `${percent}%` }}
        >
          <div className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#14532D] text-white shadow-md">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>

        <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute right-2.5 top-2.5 rounded-full bg-[#14532D]/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
          {afterLabel}
        </span>

        <input
          type="range"
          min={0}
          max={100}
          value={percent}
          onChange={(e) => setPercent(Number(e.target.value))}
          aria-label="Compare before and after images"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      <div className="flex items-center justify-between text-[11px] text-stone-500">
        <span>Drag slider left or right to compare</span>
        <span className="tabular-nums font-medium">{percent}% before / {100 - percent}% after</span>
      </div>
    </div>
  );
};
