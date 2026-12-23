import { useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { MousePointerClick, Keyboard, RotateCcw, AlertTriangle, Check } from 'lucide-react';

interface ClickLogEntry {
  id: number;
  button: 'Left' | 'Middle' | 'Right';
  deltaMs: number | null;
  fault: boolean;
}

interface KeyDef {
  code: string;
  label: string;
  width?: string;
}

const KEY_ROWS: KeyDef[][] = [
  [
    { code: 'Escape', label: 'Esc', width: 'w-12' },
    { code: 'Digit1', label: '1' },
    { code: 'Digit2', label: '2' },
    { code: 'Digit3', label: '3' },
    { code: 'Digit4', label: '4' },
    { code: 'Digit5', label: '5' },
    { code: 'Digit6', label: '6' },
    { code: 'Digit7', label: '7' },
    { code: 'Digit8', label: '8' },
    { code: 'Digit9', label: '9' },
    { code: 'Digit0', label: '0' },
    { code: 'Minus', label: '-' },
    { code: 'Equal', label: '=' },
    { code: 'Backspace', label: 'Bksp', width: 'w-20' },
  ],
  [
    { code: 'Tab', label: 'Tab', width: 'w-16' },
    { code: 'KeyQ', label: 'Q' },
    { code: 'KeyW', label: 'W' },
    { code: 'KeyE', label: 'E' },
    { code: 'KeyR', label: 'R' },
    { code: 'KeyT', label: 'T' },
    { code: 'KeyY', label: 'Y' },
    { code: 'KeyU', label: 'U' },
    { code: 'KeyI', label: 'I' },
    { code: 'KeyO', label: 'O' },
    { code: 'KeyP', label: 'P' },
    { code: 'BracketLeft', label: '[' },
    { code: 'BracketRight', label: ']' },
    { code: 'Backslash', label: '\\', width: 'w-16' },
  ],
  [
    { code: 'CapsLock', label: 'Caps', width: 'w-[72px]' },
    { code: 'KeyA', label: 'A' },
    { code: 'KeyS', label: 'S' },
    { code: 'KeyD', label: 'D' },
    { code: 'KeyF', label: 'F' },
    { code: 'KeyG', label: 'G' },
    { code: 'KeyH', label: 'H' },
    { code: 'KeyJ', label: 'J' },
    { code: 'KeyK', label: 'K' },
    { code: 'KeyL', label: 'L' },
    { code: 'Semicolon', label: ';' },
    { code: 'Quote', label: "'" },
    { code: 'Enter', label: 'Enter', width: 'w-[86px]' },
  ],
  [
    { code: 'ShiftLeft', label: 'Shift', width: 'w-24' },
    { code: 'KeyZ', label: 'Z' },
    { code: 'KeyX', label: 'X' },
    { code: 'KeyC', label: 'C' },
    { code: 'KeyV', label: 'V' },
    { code: 'KeyB', label: 'B' },
    { code: 'KeyN', label: 'N' },
    { code: 'KeyM', label: 'M' },
    { code: 'Comma', label: ',' },
    { code: 'Period', label: '.' },
    { code: 'Slash', label: '/' },
    { code: 'ShiftRight', label: 'Shift', width: 'w-24' },
  ],
  [
    { code: 'ControlLeft', label: 'Ctrl', width: 'w-16' },
    { code: 'MetaLeft', label: 'OS', width: 'w-14' },
    { code: 'AltLeft', label: 'Alt', width: 'w-14' },
    { code: 'Space', label: 'Space', width: 'flex-1 min-w-[160px]' },
    { code: 'AltRight', label: 'Alt', width: 'w-14' },
    { code: 'ControlRight', label: 'Ctrl', width: 'w-16' },
    { code: 'ArrowLeft', label: '←' },
    { code: 'ArrowDown', label: '↓' },
    { code: 'ArrowUp', label: '↑' },
    { code: 'ArrowRight', label: '→' },
  ],
];

const DOUBLE_CLICK_THRESHOLD_MS = 80;

export function KeyMouseTool() {
  // Mouse tester state
  const [counts, setCounts] = useState({ left: 0, middle: 0, right: 0 });
  const [faultCount, setFaultCount] = useState<number>(0);
  const [fastestMs, setFastestMs] = useState<number | null>(null);
  const [recentFault, setRecentFault] = useState<boolean>(false);
  const [clickLog, setClickLog] = useState<ClickLogEntry[]>([]);
  const lastClickTimeRef = useRef<{ left: number | null; middle: number | null; right: number | null }>({
    left: null,
    middle: null,
    right: null,
  });
  const logIdRef = useRef<number>(1);

  // Keyboard tester state
  const [pressedKeys, setPressedKeys] = useState<Set<string>>(() => new Set());
  const [testedKeys, setTestedKeys] = useState<Set<string>>(() => new Set());
  const [maxRollover, setMaxRollover] = useState<number>(0);
  const [lastKeyInfo, setLastKeyInfo] = useState<{ key: string; code: string } | null>(null);
  const [captureKeys, setCaptureKeys] = useState<boolean>(true);

  const handleMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    const now = performance.now();
    const btnKey: 'left' | 'middle' | 'right' =
      e.button === 1 ? 'middle' : e.button === 2 ? 'right' : 'left';
    const btnLabel: 'Left' | 'Middle' | 'Right' =
      btnKey === 'middle' ? 'Middle' : btnKey === 'right' ? 'Right' : 'Left';

    const prevTime = lastClickTimeRef.current[btnKey];
    const deltaMs = prevTime !== null ? Math.round(now - prevTime) : null;
    lastClickTimeRef.current[btnKey] = now;

    const isFault = deltaMs !== null && deltaMs < DOUBLE_CLICK_THRESHOLD_MS;

    setCounts((prev) => ({ ...prev, [btnKey]: prev[btnKey] + 1 }));
    if (deltaMs !== null) {
      setFastestMs((prev) => (prev === null || deltaMs < prev ? deltaMs : prev));
    }
    if (isFault) {
      setFaultCount((f) => f + 1);
      setRecentFault(true);
    } else {
      setRecentFault(false);
    }

    const entry: ClickLogEntry = {
      id: logIdRef.current++,
      button: btnLabel,
      deltaMs,
      fault: isFault,
    };
    setClickLog((prev) => [entry, ...prev].slice(0, 8));
  };

  const resetMouse = () => {
    setCounts({ left: 0, middle: 0, right: 0 });
    setFaultCount(0);
    setFastestMs(null);
    setRecentFault(false);
    setClickLog([]);
    lastClickTimeRef.current = { left: null, middle: null, right: null };
  };

  const maxRolloverRef = useRef<number>(0);

  const resetKeyboard = () => {
    setPressedKeys(new Set());
    setTestedKeys(new Set());
    maxRolloverRef.current = 0;
    setMaxRollover(0);
    setLastKeyInfo(null);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (captureKeys && !e.metaKey) {
        if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key) || e.code === 'Space') {
          e.preventDefault();
        }
      }

      setPressedKeys((prev) => {
        const next = new Set(prev);
        next.add(e.code);
        if (next.size > maxRolloverRef.current) {
          maxRolloverRef.current = next.size;
          setMaxRollover(next.size);
        }
        return next;
      });
      setTestedKeys((prev) => {
        if (prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.add(e.code);
        return next;
      });
      setLastKeyInfo({ key: e.key === ' ' ? 'Space' : e.key, code: e.code });
    };

    const onKeyUp = (e: KeyboardEvent) => {
      setPressedKeys((prev) => {
        if (!prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
    };

    const onBlur = () => {
      setPressedKeys(new Set());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [captureKeys]);

  return (
    <div className="space-y-6">
      {/* Mouse Switch Health Checker */}
      <section className="bg-white dark:bg-[#0F1722] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <MousePointerClick className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Mouse Double-Click Switch Health Checker</span>
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Click rapidly inside the test pad with Left, Middle, or Right buttons. Intervals under 80ms flag accidental switch bounce.
            </p>
          </div>
          <button
            type="button"
            onClick={resetMouse}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-slate-400 flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Reset Mouse</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Tactile Click Pad */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div
              onMouseDown={handleMouseDown}
              onContextMenu={(e) => e.preventDefault()}
              role="button"
              tabIndex={0}
              aria-label="Mouse double-click test pad. Click Left, Middle, or Right mouse button here."
              className={`min-h-[180px] sm:min-h-[210px] rounded-2xl border-2 border-dashed select-none flex flex-col items-center justify-center p-6 text-center transition-colors cursor-crosshair ${
                recentFault
                  ? 'bg-rose-50 dark:bg-rose-500/12 border-rose-500 text-rose-800 dark:text-rose-200'
                  : 'bg-slate-50 dark:bg-[#080D14] border-slate-300 dark:border-slate-700 hover:border-emerald-500/70 text-slate-700 dark:text-slate-300'
              }`}
            >
              {recentFault ? (
                <>
                  <AlertTriangle className="w-8 h-8 mb-2 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                  <p className="text-base font-semibold">Double-click fault detected (&lt; 80ms)</p>
                  <p className="text-xs mt-1 opacity-85">
                    Keep clicking to confirm intermittent microswitch bounce.
                  </p>
                </>
              ) : (
                <>
                  <MousePointerClick className="w-8 h-8 mb-2 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Click anywhere inside this pad
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Supports Left, Middle (wheel press), and Right buttons · Context menu suppressed
                  </p>
                </>
              )}
            </div>

            {/* Mouse Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D14] p-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">Left Clicks</p>
                <p className="mt-0.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
                  {counts.left}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D14] p-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">Middle</p>
                <p className="mt-0.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
                  {counts.middle}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D14] p-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">Right Clicks</p>
                <p className="mt-0.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
                  {counts.right}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D14] p-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">Fastest Gap</p>
                <p className="mt-0.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
                  {fastestMs !== null ? `${fastestMs}ms` : '—'}
                </p>
              </div>
              <div
                className={`col-span-2 sm:col-span-1 rounded-xl border p-3 ${
                  faultCount > 0
                    ? 'border-rose-300 dark:border-rose-500/50 bg-rose-50 dark:bg-rose-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D14]'
                }`}
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">Faults (&lt;80ms)</p>
                <p
                  className={`mt-0.5 text-xl font-semibold font-mono tabular-nums ${
                    faultCount > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {faultCount}
                </p>
              </div>
            </div>
          </div>

          {/* Recent Click Intervals */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D14] p-4 flex flex-col">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
              Recent Click Timing Log
            </p>
            {clickLog.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 py-8">
                No clicks recorded yet. Click the pad to start.
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800/80 text-xs font-mono">
                {clickLog.map((item) => (
                  <li key={item.id} className="py-2 flex items-center justify-between gap-2">
                    <span className="text-slate-700 dark:text-slate-300 font-sans font-medium">
                      {item.button} click
                    </span>
                    <span className="tabular-nums text-slate-500 dark:text-slate-400">
                      {item.deltaMs !== null ? `${item.deltaMs} ms` : 'first click'}
                    </span>
                    {item.fault ? (
                      <span className="text-rose-600 dark:text-rose-400 font-sans font-semibold flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        Fault
                      </span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400 font-sans font-medium flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        OK
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Keyboard Rollover & Key Tester */}
      <section className="bg-white dark:bg-[#0F1722] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Keyboard className="w-5 h-5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              <span>Interactive Keyboard Ghosting &amp; Rollover Tester</span>
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Press any keys—or hold several simultaneously—to inspect live illumination and maximum rollover count.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCaptureKeys((c) => !c)}
              aria-pressed={captureKeys}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap cursor-pointer ${
                captureKeys
                  ? 'border-cyan-500/60 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-800 dark:text-cyan-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
              }`}
            >
              {captureKeys ? 'Trap Space/Arrows: On' : 'Trap Space/Arrows: Off'}
            </button>
            <button
              type="button"
              onClick={resetKeyboard}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-slate-400 flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Reset Keys</span>
            </button>
          </div>
        </div>

        {/* Keyboard Metrics */}
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Pressed Now: </span>
            <strong className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 text-base">
              {pressedKeys.size}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Max Rollover (NKRO): </span>
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-50 text-base">
              {maxRollover} keys
            </strong>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Unique Keys Verified: </span>
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-50 text-base">
              {testedKeys.size}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Last Event: </span>
            <strong className="font-mono text-slate-900 dark:text-slate-50">
              {lastKeyInfo ? `${lastKeyInfo.key} (${lastKeyInfo.code})` : 'Waiting…'}
            </strong>
          </div>
        </div>

        {/* Scrollable On-Screen Keyboard */}
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[660px] space-y-2 rounded-xl bg-slate-50 dark:bg-[#080D14] border border-slate-200 dark:border-slate-800 p-4">
            {KEY_ROWS.map((row, rowIndex) => (
              <div key={rowIndex} className="flex gap-1.5 w-full">
                {row.map((keyDef) => {
                  const isActive = pressedKeys.has(keyDef.code);
                  const wasTested = testedKeys.has(keyDef.code);
                  return (
                    <div
                      key={keyDef.code}
                      className={`h-11 ${keyDef.width ?? 'flex-1 min-w-[38px]'} rounded-lg border flex items-center justify-center text-xs font-mono font-medium select-none transition-colors duration-75 ${
                        isActive
                          ? 'bg-emerald-500 border-emerald-400 text-white font-semibold'
                          : wasTested
                            ? 'bg-cyan-50 dark:bg-cyan-500/15 border-cyan-400/60 text-cyan-900 dark:text-cyan-200'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {keyDef.label}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-[3px] bg-emerald-500" aria-hidden="true" />
            <span>Currently held</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-[3px] bg-cyan-500/30 border border-cyan-400/70" aria-hidden="true" />
            <span>Verified working</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-[3px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700" aria-hidden="true" />
            <span>Untested</span>
          </span>
        </div>
      </section>
    </div>
  );
}
