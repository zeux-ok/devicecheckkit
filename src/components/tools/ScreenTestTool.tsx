import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, TouchEvent as ReactTouchEvent } from 'react';
import { Maximize2, Minimize2, RotateCcw, Grid3X3, Monitor } from 'lucide-react';

interface ColorSlide {
  id: string;
  label: string;
  hex: string;
  purpose: string;
  lightText: boolean;
}

const COLOR_SLIDES: ColorSlide[] = [
  {
    id: 'red',
    label: 'Pure Red',
    hex: '#FF0000',
    purpose: 'Isolates dead red sub-pixels',
    lightText: true,
  },
  {
    id: 'green',
    label: 'Pure Green',
    hex: '#00FF00',
    purpose: 'Best contrast for dark specks & burn-in',
    lightText: false,
  },
  {
    id: 'blue',
    label: 'Pure Blue',
    hex: '#0000FF',
    purpose: 'Reveals weak OLED blue emitters',
    lightText: true,
  },
  {
    id: 'white',
    label: 'Pure White',
    hex: '#FFFFFF',
    purpose: 'Checks brightness uniformity & tinting',
    lightText: false,
  },
  {
    id: 'black',
    label: 'Pure Black',
    hex: '#000000',
    purpose: 'Exposes stuck bright pixels & backlight bleed',
    lightText: true,
  },
  {
    id: 'grey',
    label: '50% Grey',
    hex: '#808080',
    purpose: 'OLED uniformity, banding & burn-in ghosting',
    lightText: true,
  },
];

type GridDensity = 'standard' | 'fine';

export function ScreenTestTool() {
  const [activeSlideIndex, setActiveSlideIndex] = useState<number | null>(null);
  const [showHint, setShowHint] = useState<boolean>(true);
  const [touchMode, setTouchMode] = useState<boolean>(false);
  const [gridDensity, setGridDensity] = useState<GridDensity>('standard');
  const [touchedCells, setTouchedCells] = useState<Set<number>>(() => new Set());
  const [activePointers, setActivePointers] = useState<number>(0);

  const colorOverlayRef = useRef<HTMLDivElement | null>(null);
  const touchOverlayRef = useRef<HTMLDivElement | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const isPointerDownRef = useRef<boolean>(false);

  const cols = gridDensity === 'fine' ? 12 : 8;
  const rows = gridDensity === 'fine' ? 18 : 12;
  const totalCells = cols * rows;

  const requestFull = async (el: HTMLElement | null) => {
    if (!el) return;
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else {
        const webkitEl = el as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
        if (webkitEl.webkitRequestFullscreen) {
          await webkitEl.webkitRequestFullscreen();
        }
      }
    } catch {
      // Fallback fixed fullscreen overlay still fills the viewport cleanly
    }
  };

  const exitFull = useCallback(async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore
      }
    }
    setActiveSlideIndex(null);
    setTouchMode(false);
    isPointerDownRef.current = false;
    setActivePointers(0);
  }, []);

  const flashHint = useCallback(() => {
    setShowHint(true);
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
    }
    hintTimerRef.current = window.setTimeout(() => {
      setShowHint(false);
    }, 2600);
  }, []);

  const launchColorTest = (index: number) => {
    setTouchMode(false);
    setActiveSlideIndex(index);
    flashHint();
    window.setTimeout(() => {
      void requestFull(colorOverlayRef.current);
    }, 20);
  };

  const launchTouchTest = () => {
    setActiveSlideIndex(null);
    setTouchedCells(new Set());
    setTouchMode(true);
    window.setTimeout(() => {
      void requestFull(touchOverlayRef.current);
    }, 20);
  };

  const nextSlide = useCallback(() => {
    setActiveSlideIndex((prev) => {
      if (prev === null) return null;
      return (prev + 1) % COLOR_SLIDES.length;
    });
    flashHint();
  }, [flashHint]);

  const prevSlide = useCallback(() => {
    setActiveSlideIndex((prev) => {
      if (prev === null) return null;
      return (prev - 1 + COLOR_SLIDES.length) % COLOR_SLIDES.length;
    });
    flashHint();
  }, [flashHint]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeSlideIndex !== null) {
        if (e.key === 'Escape') {
          void exitFull();
        } else if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') {
          e.preventDefault();
          nextSlide();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          prevSlide();
        }
      } else if (touchMode && e.key === 'Escape') {
        void exitFull();
      }
    };

    const onFullscreenChange = () => {
      // Keep overlay open only if explicitly closed? If user exits native fullscreen via Esc, close overlay too.
      if (!document.fullscreenElement && (activeSlideIndex !== null || touchMode)) {
        setActiveSlideIndex(null);
        setTouchMode(false);
        setActivePointers(0);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    };
  }, [activeSlideIndex, touchMode, exitFull, nextSlide, prevSlide]);

  const markCellAtPoint = useCallback(
    (clientX: number, clientY: number) => {
      const container = touchOverlayRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return;

      const col = Math.min(cols - 1, Math.max(0, Math.floor((x / rect.width) * cols)));
      const row = Math.min(rows - 1, Math.max(0, Math.floor((y / rect.height) * rows)));
      const idx = row * cols + col;

      setTouchedCells((prev) => {
        if (prev.has(idx)) return prev;
        const next = new Set(prev);
        next.add(idx);
        return next;
      });
    },
    [cols, rows]
  );

  const handleTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    setActivePointers(e.touches.length);
    for (let i = 0; i < e.touches.length; i++) {
      markCellAtPoint(e.touches[i].clientX, e.touches[i].clientY);
    }
  };

  const handleTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    setActivePointers(e.touches.length);
    for (let i = 0; i < e.touches.length; i++) {
      markCellAtPoint(e.touches[i].clientX, e.touches[i].clientY);
    }
  };

  const handleTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
    setActivePointers(e.touches.length);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    isPointerDownRef.current = true;
    setActivePointers(1);
    markCellAtPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !isPointerDownRef.current) return;
    markCellAtPoint(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    isPointerDownRef.current = false;
    setActivePointers(0);
  };

  const activeSlide = activeSlideIndex !== null ? COLOR_SLIDES[activeSlideIndex] : null;
  const touchedPct = Math.round((touchedCells.size / totalCells) * 100);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Solid Color Dead Pixel & Burn-In Tester */}
        <section className="lg:col-span-7 bg-white dark:bg-[#0F1722] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <Monitor className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Full-Screen Color Cycle</span>
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Launch solid colors fullscreen. Tap anywhere or press Spacebar to cycle; press Escape to exit.
              </p>
            </div>
            <button
              type="button"
              onClick={() => launchColorTest(0)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Start Color Cycle</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {COLOR_SLIDES.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => launchColorTest(index)}
                className="group rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden text-left bg-slate-50 dark:bg-[#080D14] hover:border-emerald-500/70 transition-colors cursor-pointer"
              >
                <div
                  className="h-20 w-full border-b border-slate-200 dark:border-slate-800/80 flex items-end justify-end p-2"
                  style={{ backgroundColor: slide.hex }}
                >
                  <span
                    className={`font-mono text-[11px] font-medium px-1.5 py-0.5 rounded ${
                      slide.lightText
                        ? 'bg-black/35 text-white'
                        : 'bg-white/75 text-slate-900'
                    }`}
                  >
                    {slide.hex}
                  </span>
                </div>
                <div className="p-3">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {slide.label}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {slide.purpose}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Interactive Touch Grid Tester */}
        <section className="lg:col-span-5 bg-white dark:bg-[#0F1722] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Grid3X3 className="w-5 h-5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              <span>Interactive Touch Grid</span>
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Swipe your finger across every cell in fullscreen mode to detect dead touch strips, ghost touches, and multi-touch drop-offs.
            </p>
          </div>

          {/* Preview Mini Matrix */}
          <div className="rounded-xl bg-slate-50 dark:bg-[#080D14] border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-4">
            <div
              className="grid gap-1 aspect-[16/10] w-full"
              style={{
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${Math.min(rows, 8)}, minmax(0, 1fr))`,
              }}
              aria-hidden="true"
            >
              {Array.from({ length: cols * Math.min(rows, 8) }).map((_, i) => {
                const isLit = touchedCells.has(i) || (touchedCells.size === 0 && i % (cols + 1) === 0);
                return (
                  <div
                    key={i}
                    className={`rounded-[3px] border transition-colors ${
                      isLit && touchedCells.size > 0
                        ? 'bg-emerald-500 border-emerald-400'
                        : isLit
                          ? 'bg-emerald-500/20 border-emerald-500/40'
                          : 'bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-800'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>
                Matrix: <strong className="font-mono text-slate-800 dark:text-slate-200">{cols}×{rows}</strong> ({totalCells} cells)
              </span>
              <span className="font-mono tabular-nums">
                {touchedCells.size > 0 ? `Last run: ${touchedPct}%` : 'Ready'}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setGridDensity('standard');
                  setTouchedCells(new Set());
                }}
                className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  gridDensity === 'standard'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Standard (8×12)
              </button>
              <button
                type="button"
                onClick={() => {
                  setGridDensity('fine');
                  setTouchedCells(new Set());
                }}
                className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  gridDensity === 'fine'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Fine (12×18)
              </button>
            </div>

            <button
              type="button"
              onClick={launchTouchTest}
              className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Grid3X3 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Launch Fullscreen Touch Grid</span>
            </button>
          </div>
        </section>
      </div>

      {/* Fullscreen Solid Color Overlay */}
      {activeSlide && activeSlideIndex !== null && (
        <div
          ref={colorOverlayRef}
          onClick={nextSlide}
          style={{ backgroundColor: activeSlide.hex }}
          className="fixed inset-0 z-50 select-none cursor-pointer"
          role="dialog"
          aria-modal="true"
          aria-label={`Fullscreen color check: ${activeSlide.label}`}
        >
          {/* Subtle top-right exit button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void exitFull();
            }}
            className="fixed top-4 right-4 z-10 min-h-[40px] px-3.5 py-2 rounded-lg bg-black/45 hover:bg-black/65 text-white text-xs font-medium backdrop-blur-sm flex items-center gap-1.5 transition-opacity cursor-pointer"
          >
            <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exit (Esc)</span>
          </button>

          {/* Auto-fading unobtrusive status caption */}
          <div
            className={`fixed bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl bg-black/50 backdrop-blur-sm text-white text-xs sm:text-sm font-medium whitespace-nowrap transition-opacity duration-300 pointer-events-none ${
              showHint ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <span>
              {activeSlide.label} ({activeSlideIndex + 1}/{COLOR_SLIDES.length})
            </span>
            <span className="mx-2 text-white/50">·</span>
            <span className="text-white/85">Tap or Space for next</span>
          </div>
        </div>
      )}

      {/* Fullscreen Touch Grid Overlay */}
      {touchMode && (
        <div
          ref={touchOverlayRef}
          className="fixed inset-0 z-50 bg-[#080D14] touch-none select-none overflow-hidden"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen interactive touch screen grid"
        >
          <div
            className="grid w-full h-full"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: totalCells }).map((_, idx) => {
              const hit = touchedCells.has(idx);
              return (
                <div
                  key={idx}
                  className={`border border-slate-800/80 transition-colors duration-75 ${
                    hit ? 'bg-emerald-500 border-emerald-400/70' : 'bg-[#0C1420]'
                  }`}
                />
              );
            })}
          </div>

          {/* Floating compact HUD */}
          <div className="pointer-events-none fixed inset-x-0 top-3 flex justify-center px-3">
            <div className="pointer-events-auto flex items-center gap-3 px-3.5 py-2 rounded-xl bg-slate-950/85 border border-slate-700/80 backdrop-blur-md text-white text-xs sm:text-sm">
              <span className="font-mono tabular-nums font-semibold text-emerald-400">
                {touchedCells.size}/{totalCells} ({touchedPct}%)
              </span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums whitespace-nowrap">
                {activePointers} {activePointers === 1 ? 'touch' : 'touches'}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setTouchedCells(new Set());
                }}
                onTouchStart={(e) => e.stopPropagation()}
                className="min-h-[32px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void exitFull();
                }}
                onTouchStart={(e) => e.stopPropagation()}
                className="min-h-[32px] px-2.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Exit</span>
              </button>
            </div>
          </div>

          {touchedPct === 100 && (
            <div className="pointer-events-none fixed bottom-6 inset-x-0 flex justify-center px-4">
              <div className="px-4 py-2 rounded-xl bg-emerald-950/90 border border-emerald-400/70 text-emerald-200 text-sm font-semibold">
                All {totalCells} touch zones verified
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
