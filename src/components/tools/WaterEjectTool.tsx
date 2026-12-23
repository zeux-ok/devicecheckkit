import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  Square,
  Volume2,
  Waves,
  ArrowDownToLine,
  RotateCcw,
  AlertTriangle,
  Check,
} from 'lucide-react';

type EjectMode = '165' | '200' | 'sweep' | 'manual';

const CYCLE_DURATION_SEC = 60;

export function WaterEjectTool() {
  const [mode, setMode] = useState<EjectMode>('165');
  const [manualFreq, setManualFreq] = useState<number>(165);
  const [pulseModulation, setPulseModulation] = useState<boolean>(true);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [remainingSec, setRemainingSec] = useState<number>(CYCLE_DURATION_SEC);
  const [liveFreq, setLiveFreq] = useState<number>(165);
  const [completedCycles, setCompletedCycles] = useState<number>(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const lfoRef = useRef<OscillatorNode | null>(null);
  const lfoGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const modeRef = useRef<EjectMode>(mode);
  const manualFreqRef = useRef<number>(manualFreq);
  const pulseRef = useRef<boolean>(pulseModulation);

  modeRef.current = mode;
  manualFreqRef.current = manualFreq;
  pulseRef.current = pulseModulation;

  const stopAudio = useCallback((markComplete = false) => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const ctx = audioCtxRef.current;
    const gain = gainRef.current;
    const osc = oscRef.current;
    const lfo = lfoRef.current;

    if (ctx && gain) {
      try {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      } catch {
        // Ignore ramp errors during teardown
      }
    }

    window.setTimeout(() => {
      try {
        osc?.stop();
        osc?.disconnect();
      } catch {
        // Already stopped
      }
      try {
        lfo?.stop();
        lfo?.disconnect();
      } catch {
        // Already stopped
      }
      try {
        lfoGainRef.current?.disconnect();
        gain?.disconnect();
        analyserRef.current?.disconnect();
      } catch {
        // Already disconnected
      }
      if (ctx && ctx.state !== 'closed') {
        void ctx.close().catch(() => {});
      }
      if (audioCtxRef.current === ctx) {
        audioCtxRef.current = null;
        oscRef.current = null;
        gainRef.current = null;
        lfoRef.current = null;
        lfoGainRef.current = null;
        analyserRef.current = null;
      }
    }, 95);

    setIsRunning(false);
    setRemainingSec(CYCLE_DURATION_SEC);
    setLiveFreq(
      modeRef.current === '200'
        ? 200
        : modeRef.current === 'manual'
          ? manualFreqRef.current
          : 165
    );
    if (markComplete) {
      setCompletedCycles((c) => c + 1);
    }
  }, []);

  const drawIdleWave = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width;
    const h = rect.height;
    ctx.clearRect(0, 0, w, h);

    const isDark = document.documentElement.classList.contains('dark');
    // Subtle center baseline
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.2)' : 'rgba(100,116,139,0.22)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Calm reference sine wave
    ctx.strokeStyle = isDark ? 'rgba(16,185,129,0.45)' : 'rgba(5,150,105,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const previewCycles = modeRef.current === 'sweep' ? 5 : modeRef.current === '200' ? 4.5 : 3.5;
    for (let x = 0; x <= w; x += 2) {
      const t = x / w;
      const amp = h * 0.14 * Math.sin(t * Math.PI);
      const y = h / 2 + Math.sin(t * Math.PI * 2 * previewCycles) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }, []);

  useEffect(() => {
    if (!isRunning) {
      drawIdleWave();
    }
  }, [isRunning, mode, manualFreq, drawIdleWave]);

    useEffect(() => {
    const onResize = () => {
      if (!isRunning) drawIdleWave();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [drawIdleWave, isRunning]);

  useEffect(() => {
    return () => stopAudio(false);
  }, [stopAudio]);
  

  const startAudio = useCallback(async () => {
    stopAudio(false);

    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const startFreq =
      modeRef.current === '200'
        ? 200
        : modeRef.current === 'manual'
          ? manualFreqRef.current
          : modeRef.current === 'sweep'
            ? 100
            : 165;
    osc.frequency.setValueAtTime(startFreq, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(pulseRef.current ? 0.65 : 0.92, ctx.currentTime + 0.12);

    // Optional amplitude pulse LFO to create stronger droplet-dislodging bursts
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(1.6, ctx.currentTime); // 1.6 pulses per second
    lfoGain.gain.setValueAtTime(pulseRef.current ? 0.3 : 0, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.72;

    osc.connect(gain);
    gain.connect(analyser);
    analyser.connect(ctx.destination);

    osc.start();
    lfo.start();

    audioCtxRef.current = ctx;
    oscRef.current = osc;
    gainRef.current = gain;
    lfoRef.current = lfo;
    lfoGainRef.current = lfoGain;
    analyserRef.current = analyser;
    startTimeRef.current = performance.now();

    setIsRunning(true);
    setRemainingSec(CYCLE_DURATION_SEC);
    setLiveFreq(startFreq);

    timerRef.current = window.setInterval(() => {
      const elapsedSec = (performance.now() - startTimeRef.current) / 1000;
      const left = Math.max(0, Math.ceil(CYCLE_DURATION_SEC - elapsedSec));
      setRemainingSec(left);
      if (elapsedSec >= CYCLE_DURATION_SEC) {
        stopAudio(true);
      }
    }, 150);

    const data = new Uint8Array(analyser.frequencyBinCount);
    const renderFrame = (now: number) => {
      if (!analyserRef.current || !audioCtxRef.current) return;

      const elapsed = (now - startTimeRef.current) / 1000;
      const currentCtx = audioCtxRef.current;
      const currentOsc = oscRef.current;

      if (currentOsc) {
        let targetFreq = 165;
        if (modeRef.current === '200') {
          targetFreq = 200;
        } else if (modeRef.current === 'manual') {
          targetFreq = manualFreqRef.current;
        } else if (modeRef.current === 'sweep') {
          // Smooth 4-second cycle sweeping 100Hz <-> 300Hz
          const phase = (Math.sin((elapsed * Math.PI * 2) / 4 - Math.PI / 2) + 1) / 2;
          targetFreq = 100 + phase * 200;
        }
        currentOsc.frequency.setTargetAtTime(targetFreq, currentCtx.currentTime, 0.04);
        setLiveFreq(Math.round(targetFreq));
      }

      if (lfoGainRef.current && gainRef.current) {
        lfoGainRef.current.gain.setTargetAtTime(
          pulseRef.current ? 0.3 : 0,
          currentCtx.currentTime,
          0.05
        );
        gainRef.current.gain.setTargetAtTime(
          pulseRef.current ? 0.65 : 0.92,
          currentCtx.currentTime,
          0.05
        );
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const cctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        if (cctx && rect.width > 0 && rect.height > 0) {
          if (
            canvas.width !== Math.round(rect.width * dpr) ||
            canvas.height !== Math.round(rect.height * dpr)
          ) {
            canvas.width = Math.round(rect.width * dpr);
            canvas.height = Math.round(rect.height * dpr);
          }
          cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const w = rect.width;
          const h = rect.height;
          cctx.clearRect(0, 0, w, h);

          // Faint grid line
          const isDark = document.documentElement.classList.contains('dark');
          cctx.strokeStyle = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(100,116,139,0.16)';
          cctx.lineWidth = 1;
          cctx.beginPath();
          cctx.moveTo(0, h / 2);
          cctx.lineTo(w, h / 2);
          cctx.stroke();

          analyserRef.current.getByteTimeDomainData(data);

          // Gradient acoustic waveform
          const grad = cctx.createLinearGradient(0, 0, w, 0);
          grad.addColorStop(0, '#06b6d4');
          grad.addColorStop(0.5, '#10b981');
          grad.addColorStop(1, '#06b6d4');

          cctx.strokeStyle = grad;
          cctx.lineWidth = 2.6;
          cctx.lineJoin = 'round';
          cctx.beginPath();
          const sliceWidth = w / data.length;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            const y = h / 2 + v * (h * 0.42);
            const x = i * sliceWidth;
            if (i === 0) cctx.moveTo(x, y);
            else cctx.lineTo(x, y);
          }
          cctx.stroke();
        }
      }

      rafRef.current = window.requestAnimationFrame(renderFrame);
    };

    rafRef.current = window.requestAnimationFrame(renderFrame);
  }, [stopAudio]);

  const progress = (CYCLE_DURATION_SEC - remainingSec) / CYCLE_DURATION_SEC;

  const modes: { id: EjectMode; label: string; desc: string }[] = [
    { id: '165', label: '165Hz Standard', desc: 'Phone bottom speaker' },
    { id: '200', label: '200Hz High', desc: 'Earpiece & dust' },
    { id: 'sweep', label: 'Deep Sweep', desc: '100Hz–300Hz scan' },
    { id: 'manual', label: 'Manual Tune', desc: 'Custom frequency' },
  ];

  const displayFreq = isRunning
    ? liveFreq
    : mode === '200'
      ? 200
      : mode === 'manual'
        ? manualFreq
        : mode === 'sweep'
          ? 165
          : 165;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Main Interactive Console */}
      <div className="lg:col-span-8 bg-white dark:bg-[#0F1722] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
        {/* Top Metrics Strip */}
        <div className="grid grid-cols-3 gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Frequency</p>
            <p className="mt-1 text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
              {displayFreq}
              <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">Hz</span>
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Countdown</p>
            <p className="mt-1 text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
              {remainingSec}
              <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">sec</span>
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">State</p>
            <p
              className={`mt-2 text-sm sm:text-base font-semibold flex items-center gap-1.5 ${
                isRunning
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Waves className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isRunning ? 'Emitting' : 'Ready'}</span>
            </p>
          </div>
        </div>

        {/* Waveform Stage */}
        <div className="relative rounded-xl bg-slate-50 dark:bg-[#080D14] border border-slate-200 dark:border-slate-800/90 h-44 sm:h-52 overflow-hidden flex items-center justify-center">
          <canvas
            ref={canvasRef}
            className="w-full h-full block"
            aria-label="Live acoustic sine wave oscilloscope"
          />
          <div className="pointer-events-none absolute top-3 left-3.5 right-3.5 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
            <span>{mode === 'sweep' ? '100Hz – 300Hz sweep' : 'Pure sine wave'}</span>
            <span className="tabular-nums">
              {pulseModulation ? 'Pulsed excursion' : 'Continuous tone'}
            </span>
          </div>
          {/* Cycle progress hairline at bottom */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-200/80 dark:bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 transition-[width] duration-150 ease-out"
              style={{ width: `${Math.min(100, progress * 100)}%` }}
            />
          </div>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="Ejection wave mode">
          {modes.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMode(item.id);
                  if (item.id === '165') setLiveFreq(165);
                  if (item.id === '200') setLiveFreq(200);
                  if (item.id === 'manual') setLiveFreq(manualFreq);
                }}
                className={`min-h-[56px] px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-50 dark:bg-emerald-500/12 border-emerald-500 dark:border-emerald-400/70 text-emerald-900 dark:text-emerald-200'
                    : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-sm font-semibold whitespace-nowrap">{item.label}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {item.desc}
                </div>
              </button>
            );
          })}
        </div>

        {/* Manual Frequency Slider */}
        {mode === 'manual' && (
          <div className="flex flex-col gap-2 pt-1">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
              <label htmlFor="manual-freq-slider">Custom Sine Frequency</label>
              <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {manualFreq} Hz
              </span>
            </div>
            <input
              id="manual-freq-slider"
              type="range"
              min={100}
              max={350}
              step={1}
              value={manualFreq}
              onChange={(e) => setManualFreq(Number(e.target.value))}
              className="precision-slider"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
              <span>100 Hz</span>
              <span>165 Hz</span>
              <span>225 Hz</span>
              <span>350 Hz</span>
            </div>
          </div>
        )}

        {/* Primary Action Row */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
          {!isRunning ? (
            <button
              type="button"
              onClick={() => void startAudio()}
              className="flex-1 min-h-[54px] px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-semibold text-base flex items-center justify-center gap-2.5 transition-all cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">
                {mode === 'sweep'
                  ? 'Start Deep Sweep (100–300Hz)'
                  : `Start Water Eject (${mode === 'manual' ? manualFreq : mode === '200' ? 200 : 165}Hz)`}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => stopAudio(false)}
              className="flex-1 min-h-[54px] px-6 py-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-[0.99] text-white font-semibold text-base flex items-center justify-center gap-2.5 transition-all cursor-pointer"
            >
              <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Stop Ejection ({remainingSec}s left)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setPulseModulation((p) => !p)}
            aria-pressed={pulseModulation}
            className={`min-h-[54px] px-4 py-3 rounded-xl border text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              pulseModulation
                ? 'border-cyan-500/60 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-800 dark:text-cyan-300'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300'
            }`}
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{pulseModulation ? 'Pulse: On' : 'Pulse: Off'}</span>
          </button>
        </div>

        {completedCycles > 0 && !isRunning && (
          <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300">
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {completedCycles} full 60-second {completedCycles === 1 ? 'cycle' : 'cycles'} completed.
              Blot the grille dry and test sound clarity.
            </span>
          </div>
        )}
      </div>

      {/* Volume & Safety Protocol Side Panel */}
      <aside className="lg:col-span-4 bg-white dark:bg-[#0F1722] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col gap-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Volume &amp; Safety Guide
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Follow these four steps so air displacement pushes water cleanly out instead of deeper inside.
          </p>
        </div>

        <ol className="space-y-4 text-sm">
          <li className="flex items-start gap-3">
            <Volume2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                1. Turn volume to 100%
              </p>
              <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                Disconnect Bluetooth earbuds and switch off silent mode so the built-in speaker reaches full excursion.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <ArrowDownToLine className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                2. Place phone face-down
              </p>
              <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                Angle the speaker grille downward over a dry microfiber cloth so gravity assists ejected droplets.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <Waves className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                3. Run 1–2 full cycles
              </p>
              <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                Start with 165Hz Standard. If audio still sounds muffled, switch to Deep Sweep (100Hz–300Hz).
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                4. Never use heat or pins
              </p>
              <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                Avoid hair dryers, needles, or compressed air—they can puncture the waterproof acoustic mesh permanently.
              </p>
            </div>
          </li>
        </ol>

        <div className="mt-auto pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          Audio is synthesized locally via the Web Audio API. Zero recordings or telemetry leave your device.
        </div>
      </aside>
    </div>
  );
}
