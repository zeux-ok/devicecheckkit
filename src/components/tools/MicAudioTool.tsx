import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Headphones,
  Square,
  Volume2,
  Circle,
  AlertTriangle,
  Trash2,
} from 'lucide-react';

type AudioToneKind = 'left' | 'right' | 'bass' | null;

const RECORD_DURATION_SEC = 5;

export function MicAudioTool() {
  const [micActive, setMicActive] = useState<boolean>(false);
  const [echoEnabled, setEchoEnabled] = useState<boolean>(false);
  const [levelPct, setLevelPct] = useState<number>(0);
  const [peakPct, setPeakPct] = useState<number>(0);
  const [dbValue, setDbValue] = useState<number>(-60);
  const [micError, setMicError] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordCountdown, setRecordCountdown] = useState<number>(RECORD_DURATION_SEC);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);

  const [playingTone, setPlayingTone] = useState<AudioToneKind>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const echoGainRef = useRef<GainNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const peakHoldRef = useRef<number>(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);

  const toneCtxRef = useRef<AudioContext | null>(null);
  const toneTimeoutRef = useRef<number | null>(null);

  const stopTone = useCallback(() => {
    if (toneTimeoutRef.current !== null) {
      window.clearTimeout(toneTimeoutRef.current);
      toneTimeoutRef.current = null;
    }
    if (toneCtxRef.current && toneCtxRef.current.state !== 'closed') {
      void toneCtxRef.current.close().catch(() => {});
    }
    toneCtxRef.current = null;
    setPlayingTone(null);
  }, []);

  const stopMic = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    recorderRef.current = null;
    setIsRecording(false);
    setRecordCountdown(RECORD_DURATION_SEC);

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (micCtxRef.current && micCtxRef.current.state !== 'closed') {
      void micCtxRef.current.close().catch(() => {});
    }
    micCtxRef.current = null;
    analyserRef.current = null;
    echoGainRef.current = null;
    setMicActive(false);
    setEchoEnabled(false);
    setLevelPct(0);
    setDbValue(-60);
  }, []);

  useEffect(() => {
    return () => {
      stopMic();
      stopTone();
    };
  }, [stopMic, stopTone]);

  useEffect(() => {
    return () => {
      if (recordingUrl) {
        URL.revokeObjectURL(recordingUrl);
      }
    };
  }, [recordingUrl]);

  const drawMeterWave = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;

    const timeData = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(timeData);

    let sumSquares = 0;
    for (let i = 0; i < timeData.length; i++) {
      const normalized = (timeData[i] - 128) / 128;
      sumSquares += normalized * normalized;
    }
    const rms = Math.sqrt(sumSquares / timeData.length);
    const pct = Math.min(100, Math.round(rms * 240));
    const db = rms > 0.0005 ? Math.max(-60, Math.round(20 * Math.log10(rms))) : -60;

    if (pct > peakHoldRef.current) {
      peakHoldRef.current = pct;
      setPeakPct(pct);
    }

    setLevelPct(pct);
    setDbValue(db);

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (ctx && rect.width > 0 && rect.height > 0) {
        if (
          canvas.width !== Math.round(rect.width * dpr) ||
          canvas.height !== Math.round(rect.height * dpr)
        ) {
          canvas.width = Math.round(rect.width * dpr);
          canvas.height = Math.round(rect.height * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const w = rect.width;
        const h = rect.height;
        ctx.clearRect(0, 0, w, h);

        const isDark = document.documentElement.classList.contains('dark');
        ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(100,116,139,0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        ctx.stroke();

        ctx.strokeStyle = pct > 88 ? '#f43f5e' : '#10b981';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const step = w / timeData.length;
        for (let i = 0; i < timeData.length; i++) {
          const v = (timeData[i] - 128) / 128;
          const y = h / 2 + v * h * 0.48;
          const x = i * step;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    rafRef.current = window.requestAnimationFrame(drawMeterWave);
  }, []);

  const startMic = useCallback(async (): Promise<MediaStream | null> => {
    setMicError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('This browser does not support microphone capture. Try a modern Chrome, Safari, or Firefox browser.');
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioContextClass();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.78;

      // Optional slight delay echo loopback (off by default to prevent howling)
      const delay = ctx.createDelay(1.0);
      delay.delayTime.setValueAtTime(0.22, ctx.currentTime);
      const echoGain = ctx.createGain();
      echoGain.gain.setValueAtTime(0, ctx.currentTime);

      source.connect(analyser);
      source.connect(delay);
      delay.connect(echoGain);
      echoGain.connect(ctx.destination);

      streamRef.current = stream;
      micCtxRef.current = ctx;
      analyserRef.current = analyser;
      echoGainRef.current = echoGain;
      peakHoldRef.current = 0;
      setPeakPct(0);
      setMicActive(true);
      setEchoEnabled(false);

      rafRef.current = window.requestAnimationFrame(drawMeterWave);
      return stream;
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow mic access in your browser address bar and try again.'
          : 'Could not access a microphone. Check that your headset or internal mic is connected.';
      setMicError(message);
      return null;
    }
  }, [drawMeterWave]);

  const toggleEcho = () => {
    const next = !echoEnabled;
    setEchoEnabled(next);
    if (echoGainRef.current && micCtxRef.current) {
      echoGainRef.current.gain.setTargetAtTime(next ? 0.75 : 0, micCtxRef.current.currentTime, 0.04);
    }
  };

  const startVoiceRecording = async () => {
    if (isRecording) return;
    let stream = streamRef.current;
    if (!stream) {
      stream = await startMic();
      if (!stream) return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setMicError('Local audio recording is not supported in this browser.');
      return;
    }

    // Mute echo while recording so speaker bleed doesn't corrupt playback
    if (echoEnabled && echoGainRef.current && micCtxRef.current) {
      echoGainRef.current.gain.setTargetAtTime(0, micCtxRef.current.currentTime, 0.02);
      setEchoEnabled(false);
    }

    if (recordingUrl) {
      URL.revokeObjectURL(recordingUrl);
      setRecordingUrl(null);
    }

    recordChunksRef.current = [];
    const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', ''];
    const supportedMime = mimeCandidates.find(
      (m) => m === '' || (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m))
    );

    try {
      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        if (recordChunksRef.current.length > 0) {
          const blob = new Blob(recordChunksRef.current, {
            type: recorder.mimeType || 'audio/webm',
          });
          setRecordingUrl(URL.createObjectURL(blob));
        }
        setIsRecording(false);
        setRecordCountdown(RECORD_DURATION_SEC);
      };

      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordCountdown(RECORD_DURATION_SEC);

      const startMs = performance.now();
      recordTimerRef.current = window.setInterval(() => {
        const elapsed = (performance.now() - startMs) / 1000;
        const left = Math.max(0, Math.ceil(RECORD_DURATION_SEC - elapsed));
        setRecordCountdown(left);
        if (elapsed >= RECORD_DURATION_SEC) {
          if (recordTimerRef.current !== null) {
            window.clearInterval(recordTimerRef.current);
            recordTimerRef.current = null;
          }
          if (recorder.state === 'recording') {
            recorder.stop();
          }
        }
      }, 100);
    } catch {
      setMicError('Could not start local voice recorder. Try stopping and restarting the microphone.');
    }
  };

  const stopRecordingEarly = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  const playStereoTest = async (kind: Exclude<AudioToneKind, null>) => {
    stopTone();

    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    toneCtxRef.current = ctx;
    setPlayingTone(kind);

    const now = ctx.currentTime;
    const duration = kind === 'bass' ? 3.2 : 1.9;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'bass') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(60, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.55, now + 0.12);
      gain.gain.setValueAtTime(0.55, now + duration - 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
    } else {
      // Pleasant dual-tone chime clearly panned Left (-1) or Right (+1)
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(kind === 'left' ? 440 : 587.33, now);
      osc.frequency.setValueAtTime(kind === 'left' ? 554.37 : 659.25, now + 0.45);
      osc.frequency.setValueAtTime(kind === 'left' ? 440 : 587.33, now + 0.95);
      osc.frequency.setValueAtTime(kind === 'left' ? 554.37 : 659.25, now + 1.35);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.32, now + 0.05);
      gain.gain.setValueAtTime(0.32, now + duration - 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(kind === 'left' ? -1 : 1, now);
        osc.connect(gain);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        osc.connect(gain);
        gain.connect(ctx.destination);
      }
    }

    osc.start(now);
    osc.stop(now + duration + 0.02);

    toneTimeoutRef.current = window.setTimeout(() => {
      stopTone();
    }, (duration + 0.08) * 1000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Live Mic Meter, Echo Loopback & 5-Second Playback */}
      <section className="lg:col-span-7 bg-white dark:bg-[#0F1722] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Mic className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Live Microphone Tester</span>
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Monitor real-time input levels locally in your browser. Zero audio is ever uploaded.
            </p>
          </div>
          {!micActive ? (
            <button
              type="button"
              onClick={() => void startMic()}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Enable Microphone</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopMic}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MicOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Stop Mic</span>
            </button>
          )}
        </div>

        {micError && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/40 text-sm text-rose-800 dark:text-rose-200">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{micError}</span>
          </div>
        )}

        {/* Audio Level Meter + Waveform */}
        <div className="rounded-xl bg-slate-50 dark:bg-[#080D14] border border-slate-200 dark:border-slate-800 p-4 space-y-4">
          <div className="grid grid-cols-3 gap-3 text-left">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Live Level</p>
              <p className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-50">
                {levelPct}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Peak Hold</p>
              <p className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-50">
                {peakPct}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Relative dB</p>
              <p className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-50">
                {micActive ? `${dbValue} dB` : '—'}
              </p>
            </div>
          </div>

          <div className="h-4 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden relative">
            <div
              className={`h-full transition-[width] duration-75 ${
                levelPct > 88
                  ? 'bg-rose-500'
                  : levelPct > 65
                    ? 'bg-amber-400'
                    : 'bg-gradient-to-r from-cyan-500 to-emerald-500'
              }`}
              style={{ width: `${levelPct}%` }}
            />
          </div>

          <div className="h-24 w-full rounded-lg overflow-hidden border border-slate-200/70 dark:border-slate-800/80 bg-white dark:bg-[#0B111B]">
            <canvas
              ref={canvasRef}
              className="w-full h-full block"
              aria-label="Live microphone waveform"
            />
          </div>
        </div>

        {/* Echo Loopback Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Hear Yourself (Echo Loopback)
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Plays your mic back with a 220ms delay. Use headphones to avoid speaker feedback.
            </p>
          </div>
          <button
            type="button"
            disabled={!micActive}
            onClick={toggleEcho}
            aria-pressed={echoEnabled}
            className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              echoEnabled
                ? 'bg-cyan-600 border-cyan-500 text-white'
                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-400'
            }`}
          >
            {echoEnabled ? 'Echo: On' : 'Echo: Off'}
          </button>
        </div>

        {/* 5-Second Local Record & Playback */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                5-Second Voice Record &amp; Playback
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Stored strictly in local browser memory until cleared or tab close.
              </p>
            </div>
            {!isRecording ? (
              <button
                type="button"
                onClick={() => void startVoiceRecording()}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Circle className="w-3.5 h-3.5 fill-rose-500 text-rose-500" aria-hidden="true" />
                <span>Record 5s Sample</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecordingEarly}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Recording… {recordCountdown}s</span>
              </button>
            )}
          </div>

          {recordingUrl && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#080D14] border border-slate-200 dark:border-slate-800">
              <audio controls src={recordingUrl} className="w-full h-10" />
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(recordingUrl);
                  setRecordingUrl(null);
                }}
                aria-label="Delete local recording"
                className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Stereo Earphone & Sub-Bass Checker */}
      <section className="lg:col-span-5 bg-white dark:bg-[#0F1722] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <Headphones className="w-5 h-5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
            <span>Stereo Earphone &amp; Bass Test</span>
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Tap a channel below to verify wired or Bluetooth left/right balance and low-frequency seal.
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => void playStereoTest('left')}
            className={`w-full min-h-[64px] px-5 py-3.5 rounded-xl border text-left flex items-center justify-between transition-colors cursor-pointer ${
              playingTone === 'left'
                ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                : 'bg-slate-50 dark:bg-[#080D14] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:border-emerald-500/60'
            }`}
          >
            <div>
              <div className="text-sm font-semibold">Test Left Channel (L)</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Stereo pan -1.0 · 440Hz / 554Hz chime
              </div>
            </div>
            <Volume2 className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => void playStereoTest('right')}
            className={`w-full min-h-[64px] px-5 py-3.5 rounded-xl border text-left flex items-center justify-between transition-colors cursor-pointer ${
              playingTone === 'right'
                ? 'bg-cyan-50 dark:bg-cyan-500/15 border-cyan-500 text-cyan-900 dark:text-cyan-200'
                : 'bg-slate-50 dark:bg-[#080D14] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:border-cyan-500/60'
            }`}
          >
            <div>
              <div className="text-sm font-semibold">Test Right Channel (R)</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Stereo pan +1.0 · 587Hz / 659Hz chime
              </div>
            </div>
            <Volume2 className="w-5 h-5 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => void playStereoTest('bass')}
            className={`w-full min-h-[64px] px-5 py-3.5 rounded-xl border text-left flex items-center justify-between transition-colors cursor-pointer ${
              playingTone === 'bass'
                ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-500 text-amber-900 dark:text-amber-200'
                : 'bg-slate-50 dark:bg-[#080D14] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:border-amber-500/60'
            }`}
          >
            <div>
              <div className="text-sm font-semibold">Sub-Bass 60Hz Check</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pure 60Hz sine · 3.2 seconds centered
              </div>
            </div>
            <Volume2 className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          </button>

          {playingTone && (
            <button
              type="button"
              onClick={stopTone}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Stop Test Tone</span>
            </button>
          )}
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
          <p className="font-semibold text-slate-700 dark:text-slate-300">Quick diagnosis tip</p>
          <p>
            If both ears play during the Left or Right test, check whether Mono Audio is enabled in your device Accessibility settings.
          </p>
        </div>
      </section>
    </div>
  );
}
