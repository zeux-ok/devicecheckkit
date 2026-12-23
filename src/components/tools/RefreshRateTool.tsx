import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Gauge } from 'lucide-react';

function classifyRefreshRate(hz: number): string {
  if (hz >= 220) return '240Hz+ class';
  if (hz >= 158) return '165Hz class';
  if (hz >= 134) return '144Hz class';
  if (hz >= 110) return '120Hz class';
  if (hz >= 82) return '90Hz class';
  if (hz >= 52) return '60Hz class';
  if (hz >= 25) return '30Hz / throttled';
  return 'Calibrating…';
}

export function RefreshRateTool() {
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [liveHz, setLiveHz] = useState<number>(0);
  const [frameMs, setFrameMs] = useState<number>(0);
  const [peakHz, setPeakHz] = useState<number>(0);
  const [minHz, setMinHz] = useState<number>(0);
  const [sampleCount, setSampleCount] = useState<number>(0);

  const trackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const jitterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isPausedRef = useRef<boolean>(isPaused);
  const deltasRef = useRef<number[]>([]);
  const historyRef = useRef<number[]>([]);
  const peakRef = useRef<number>(0);
  const minRef = useRef<number>(Infinity);
  const samplesRef = useRef<number>(0);

  isPausedRef.current = isPaused;

  const resetStats = () => {
    deltasRef.current = [];
    historyRef.current = [];
    peakRef.current = 0;
    minRef.current = Infinity;
    samplesRef.current = 0;
    setLiveHz(0);
    setFrameMs(0);
    setPeakHz(0);
    setMinHz(0);
    setSampleCount(0);
  };

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let lastUiUpdate = performance.now();
    let posPhase = 0;
    let acc30 = 0;
    let pos30 = 0;
    let acc60 = 0;
    let pos60 = 0;

    const tick = (now: number) => {
      if (!isPausedRef.current) {
        const dt = now - lastTime;
        lastTime = now;

        // Ignore extreme background-tab resume spikes
        if (dt > 1 && dt < 200) {
          deltasRef.current.push(dt);
          if (deltasRef.current.length > 45) deltasRef.current.shift();

          historyRef.current.push(dt);
          if (historyRef.current.length > 140) historyRef.current.shift();

          // Advance smooth comparison lanes (speed: 0.42 cycles/sec)
          const sec = dt / 1000;
          posPhase = (posPhase + sec * 0.42) % 1;

          acc60 += sec;
          if (acc60 >= 1 / 60) {
            pos60 = posPhase;
            acc60 %= 1 / 60;
          }

          acc30 += sec;
          if (acc30 >= 1 / 30) {
            pos30 = posPhase;
            acc30 %= 1 / 30;
          }

          samplesRef.current += 1;

          if (now - lastUiUpdate > 160 && deltasRef.current.length >= 6) {
            const sorted = [...deltasRef.current].sort((a, b) => a - b);
            const medianDt = sorted[Math.floor(sorted.length / 2)];
            const measuredHz = Math.min(480, Math.max(1, 1000 / medianDt));

            if (samplesRef.current > 20) {
              if (measuredHz > peakRef.current) {
                peakRef.current = measuredHz;
                setPeakHz(Math.round(measuredHz));
              }
              if (measuredHz < minRef.current) {
                minRef.current = measuredHz;
                setMinHz(Math.round(measuredHz));
              }
            }

            setLiveHz(Math.round(measuredHz));
            setFrameMs(Number(medianDt.toFixed(2)));
            setSampleCount(samplesRef.current);
            lastUiUpdate = now;
          }
        }

        // Draw Comparison Motion Tracks
        const tCanvas = trackCanvasRef.current;
        if (tCanvas) {
          const ctx = tCanvas.getContext('2d');
          const dpr = window.devicePixelRatio || 1;
          const rect = tCanvas.getBoundingClientRect();
          if (ctx && rect.width > 0 && rect.height > 0) {
            if (
              tCanvas.width !== Math.round(rect.width * dpr) ||
              tCanvas.height !== Math.round(rect.height * dpr)
            ) {
              tCanvas.width = Math.round(rect.width * dpr);
              tCanvas.height = Math.round(rect.height * dpr);
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const w = rect.width;
            const h = rect.height;
            ctx.clearRect(0, 0, w, h);

            const isDark = document.documentElement.classList.contains('dark');
            const laneH = h / 3;
            const blockW = Math.max(38, Math.min(60, w * 0.08));
            const travel = w - blockW - 140;

            const lanes = [
              {
                label: 'Live Native',
                sub: deltasRef.current.length >= 6 ? `${Math.round(1000 / (deltasRef.current.reduce((a, b) => a + b, 0) / deltasRef.current.length))} Hz` : '…',
                pos: posPhase,
                color: '#10b981',
              },
              {
                label: '60 FPS Ref',
                sub: '16.7 ms',
                pos: pos60,
                color: '#06b6d4',
              },
              {
                label: '30 FPS Ref',
                sub: '33.3 ms',
                pos: pos30,
                color: '#f59e0b',
              },
            ];

            lanes.forEach((lane, i) => {
              const y0 = i * laneH;
              if (i > 0) {
                ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(100,116,139,0.18)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(0, y0);
                ctx.lineTo(w, y0);
                ctx.stroke();
              }

              // Subtle guide rail
              const railX = 116;
              ctx.fillStyle = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.04)';
              ctx.fillRect(railX, y0 + 10, w - railX - 16, laneH - 20);

              // Labels
              ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
              ctx.font = '600 12px "DM Sans", sans-serif';
              ctx.textBaseline = 'middle';
              ctx.fillText(lane.label, 14, y0 + laneH / 2 - 8);

              ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
              ctx.font = '500 11px "JetBrains Mono", monospace';
              ctx.fillText(lane.sub, 14, y0 + laneH / 2 + 10);

              // Moving puck (ping-pong smooth wave? linear wrap is easiest to judge motion blur)
              const px = railX + Math.max(0, travel) * lane.pos;
              const py = y0 + 12;
              const ph = laneH - 24;
              ctx.fillStyle = lane.color;
              ctx.beginPath();
              ctx.roundRect(px, py, blockW, ph, 6);
              ctx.fill();

              // Crisp vertical registration stripes inside puck to reveal ghosting/blur
              ctx.fillStyle = 'rgba(255,255,255,0.75)';
              ctx.fillRect(px + blockW * 0.28, py + 6, 3, ph - 12);
              ctx.fillRect(px + blockW * 0.66, py + 6, 3, ph - 12);
            });
          }
        }

        // Draw Frame-Time Jitter Graph
        const jCanvas = jitterCanvasRef.current;
        if (jCanvas) {
          const ctx = jCanvas.getContext('2d');
          const dpr = window.devicePixelRatio || 1;
          const rect = jCanvas.getBoundingClientRect();
          if (ctx && rect.width > 0 && rect.height > 0) {
            if (
              jCanvas.width !== Math.round(rect.width * dpr) ||
              jCanvas.height !== Math.round(rect.height * dpr)
            ) {
              jCanvas.width = Math.round(rect.width * dpr);
              jCanvas.height = Math.round(rect.height * dpr);
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const w = rect.width;
            const h = rect.height;
            ctx.clearRect(0, 0, w, h);

            const isDark = document.documentElement.classList.contains('dark');
            const maxMs = 40;

            // Target lines: 8.33ms (120Hz) & 16.67ms (60Hz)
            [
              { ms: 8.33, label: '120Hz (8.3ms)', color: 'rgba(16,185,129,0.4)' },
              { ms: 16.67, label: '60Hz (16.7ms)', color: 'rgba(6,182,212,0.4)' },
              { ms: 33.33, label: '30Hz (33.3ms)', color: 'rgba(245,158,11,0.4)' },
            ].forEach((ref) => {
              const y = h - (ref.ms / maxMs) * h;
              ctx.strokeStyle = ref.color;
              ctx.lineWidth = 1;
              ctx.setLineDash([4, 5]);
              ctx.beginPath();
              ctx.moveTo(0, y);
              ctx.lineTo(w, y);
              ctx.stroke();
              ctx.setLineDash([]);

              ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
              ctx.font = '500 10px "JetBrains Mono", monospace';
              ctx.fillText(ref.label, 8, Math.max(10, y - 4));
            });

            const hist = historyRef.current;
            if (hist.length > 1) {
              ctx.strokeStyle = '#10b981';
              ctx.lineWidth = 2;
              ctx.beginPath();
              hist.forEach((msVal, idx) => {
                const x = (idx / 139) * w;
                const clamped = Math.min(maxMs, Math.max(0, msVal));
                const y = h - (clamped / maxMs) * h;
                if (idx === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              });
              ctx.stroke();
            }
          }
        }
      } else {
        lastTime = now;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

  return (
    <div className="space-y-6">
      {/* Live KPI Strip */}
      <div className="bg-white dark:bg-[#0F1722] border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <Gauge className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <div>
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
                  {liveHz > 0 ? liveHz : '—'}
                  <span className="ml-1 text-base font-normal text-slate-500 dark:text-slate-400">Hz</span>
                </span>
                <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                  {liveHz > 0 ? classifyRefreshRate(liveHz) : 'Measuring display…'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Rolling median via requestAnimationFrame · Device Pixel Ratio {dpr}x
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-slate-400 flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              {isPaused ? (
                <>
                  <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                  <span>Pause</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={resetStats}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Frame Time</p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
              {frameMs > 0 ? frameMs.toFixed(2) : '—'}
              <span className="ml-1 text-xs font-normal text-slate-500">ms</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Peak Measured</p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
              {peakHz > 0 ? peakHz : '—'}
              <span className="ml-1 text-xs font-normal text-slate-500">Hz</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Lowest Recorded</p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
              {minHz > 0 ? minHz : '—'}
              <span className="ml-1 text-xs font-normal text-slate-500">Hz</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Frames Sampled</p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
              {sampleCount.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Motion Comparison Bars */}
      <div className="bg-white dark:bg-[#0F1722] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Visual Motion Comparison (Live Hz vs 60 FPS vs 30 FPS)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track the vertical white bars to spot motion blur and stutter differences.
          </p>
        </div>
        <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D14] h-56 sm:h-60">
          <canvas
            ref={trackCanvasRef}
            className="w-full h-full block"
            aria-label="Moving bar comparison between live refresh rate, 60 FPS, and 30 FPS"
          />
        </div>
      </div>

      {/* Frame-Time Jitter Graph */}
      <div className="bg-white dark:bg-[#0F1722] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Live Frame-Time Stability (ms)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Flat line near 8.3ms confirms steady 120Hz · 16.7ms confirms steady 60Hz
          </p>
        </div>
        <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D14] h-40">
          <canvas
            ref={jitterCanvasRef}
            className="w-full h-full block"
            aria-label="Real-time frame time stability graph in milliseconds"
          />
        </div>
      </div>
    </div>
  );
}
