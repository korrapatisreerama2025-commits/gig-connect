import React, { useEffect, useState } from 'react';
import { MapPin, RotateCcw, Trash2 } from 'lucide-react';

interface Pin {
  xPct: number;
  yPct: number;
}

interface PhotoAnnotatorProps {
  file: File;
  onPinsChange?: (pins: Pin[]) => void;
}

export const PhotoAnnotator: React.FC<PhotoAnnotatorProps> = ({ file, onPinsChange }) => {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [pins, setPins] = useState<Pin[]>([]);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setPins([]);
    onPinsChange?.([]);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const yPct = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    const next = [...pins.slice(-4), { xPct, yPct }];
    setPins(next);
    onPinsChange?.(next);
  };

  const undo = () => {
    const next = pins.slice(0, -1);
    setPins(next);
    onPinsChange?.(next);
  };

  const clear = () => {
    setPins([]);
    onPinsChange?.([]);
  };

  if (!previewUrl) return null;

  return (
    <div className="mt-2 rounded-xl border border-stone-200 bg-[#FAF8F4] p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-600">
        <span className="inline-flex items-center gap-1 font-medium">
          <MapPin className="h-3.5 w-3.5 text-red-600" />
          Tap the image to mark the exact issue spot ({pins.length}/5 pins)
        </span>
        {pins.length > 0 && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={undo} className="inline-flex items-center gap-1 text-stone-600 hover:text-[#14532D]">
              <RotateCcw className="h-3 w-3" /> Undo
            </button>
            <button type="button" onClick={clear} className="inline-flex items-center gap-1 text-red-600 hover:underline">
              <Trash2 className="h-3 w-3" /> Clear
            </button>
          </div>
        )}
      </div>
      <div
        onClick={handleClick}
        className="relative inline-block max-h-60 w-full cursor-crosshair overflow-hidden rounded-lg border border-stone-200 bg-white"
      >
        <img src={previewUrl} alt="Problem photo" className="max-h-60 w-full object-contain" draggable={false} />
        {pins.map((p, idx) => (
          <span
            key={idx}
            className="pointer-events-none absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-red-600 text-[11px] font-bold text-white shadow-md ring-2 ring-red-400/50"
            style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
          >
            {idx + 1}
          </span>
        ))}
      </div>
    </div>
  );
};
