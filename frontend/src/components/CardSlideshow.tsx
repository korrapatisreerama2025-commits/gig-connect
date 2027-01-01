import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CardSlideshowProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  itemsPerSlide?: number;
  autoPlayMs?: number;
  title?: string;
  eyebrow?: string;
  subtitle?: string;
  action?: React.ReactNode;
  keyExtractor: (item: T, index: number) => string;
}

export function CardSlideshow<T>({
  items,
  renderItem,
  itemsPerSlide = 3,
  autoPlayMs = 4500,
  title,
  eyebrow,
  subtitle,
  action,
  keyExtractor,
}: CardSlideshowProps<T>) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const pageSize = Math.max(1, itemsPerSlide);
  const totalSlides = Math.max(1, Math.ceil(items.length / pageSize));

  useEffect(() => {
    if (paused || totalSlides <= 1 || !autoPlayMs) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % totalSlides);
    }, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [paused, totalSlides, autoPlayMs]);

  const goPrev = () => setSlideIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  const goNext = () => setSlideIndex((prev) => (prev + 1) % totalSlides);

  const slides: T[][] = [];
  for (let i = 0; i < totalSlides; i += 1) {
    slides.push(items.slice(i * pageSize, i * pageSize + pageSize));
  }

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="w-full"
    >
      {(title || action) && (
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            {eyebrow && (
              <p className="text-xs font-bold uppercase tracking-widest text-[#16A34A]">{eyebrow}</p>
            )}
            {title && (
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">{title}</h2>
            )}
            {subtitle && <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-3">
            {action}
            {totalSlides > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous slide"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#14532D] shadow-md ring-1 ring-slate-200/80 transition-all hover:bg-[#14532D] hover:text-white active:scale-95"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next slide"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#14532D] shadow-md ring-1 ring-slate-200/80 transition-all hover:bg-[#14532D] hover:text-white active:scale-95"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="overflow-hidden py-2">
        <div
          className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `translate3d(-${slideIndex * 100}%, 0, 0)` }}
        >
          {slides.map((group, sIdx) => (
            <div
              key={sIdx}
              className="grid w-full shrink-0 gap-6"
              style={{
                gridTemplateColumns: `repeat(${Math.min(pageSize, Math.max(1, group.length))}, minmax(0, 1fr))`,
              }}
            >
              {group.map((item, idx) => (
                <div key={keyExtractor(item, sIdx * pageSize + idx)} className="min-w-0">
                  {renderItem(item, sIdx * pageSize + idx)}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {totalSlides > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSlideIndex(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === slideIndex ? 'w-8 bg-[#14532D]' : 'w-2 bg-slate-300 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
