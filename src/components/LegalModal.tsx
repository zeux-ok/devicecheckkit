import { useEffect, useState } from 'react';
import { X, Mail, Check, Copy, ShieldCheck } from 'lucide-react';
import { SITE_NAME, SITE_TAGLINE, SUPPORT_EMAIL } from '../data/seoContent';

export type LegalModalType = 'about' | 'privacy' | 'contact' | null;

interface LegalModalProps {
  activeModal: LegalModalType;
  onClose: () => void;
}

export function LegalModal({ activeModal, onClose }: LegalModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, onClose]);

  if (!activeModal) return null;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const title =
    activeModal === 'about'
      ? `About ${SITE_NAME}`
      : activeModal === 'privacy'
        ? 'Privacy Policy'
        : 'Contact Us';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0F1722] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="legal-modal-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-50"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 text-sm leading-relaxed text-slate-600 dark:text-slate-300 space-y-4">
          {activeModal === 'about' && (
            <>
              <p>
                <strong className="text-slate-900 dark:text-slate-100">{SITE_NAME}</strong> — {SITE_TAGLINE}.
              </p>
              <p>
                We built this diagnostic suite so anyone can eject water from muffled phone speakers, check AMOLED screens for dead pixels or burn-in, verify microphone clarity, confirm 120Hz refresh rates, and spot failing mouse microswitches—without installing bloated apps or creating accounts.
              </p>
              <p>
                Every tool leverages native browser hardware APIs (Web Audio API, MediaDevices, Fullscreen API, Pointer Events, and requestAnimationFrame) so checks run instantly on Android, iPhone, macOS, Windows, and Linux.
              </p>
            </>
          )}

          {activeModal === 'privacy' && (
            <>
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200">
                <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-xs sm:text-sm font-medium">
                  100% Local Browser Execution: Microphone audio, 5-second voice recordings, touch coordinates, keystrokes, and screen tests never leave your device.
                </p>
              </div>
              <p>
                DeviceCheckKit operates with zero backend storage and zero server-side processing. When you grant microphone permission for the Live Mic Tester, the audio stream stays exclusively inside local browser memory (RAM) and is discarded immediately when you stop the test or close the tab.
              </p>
              <p>
                Only your light/dark appearance preference is saved locally using standard browser <code className="font-mono text-xs">localStorage</code>. We do not collect personal data, account credentials, or hardware serial identifiers.
              </p>
            </>
          )}

          {activeModal === 'contact' && (
            <>
              <p>
                Have a feature suggestion, browser compatibility report, or business inquiry? Reach out to our team directly by email:
              </p>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-[#080D14] border border-slate-200 dark:border-slate-800">
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="flex items-center gap-2 font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline break-all"
                >
                  <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{SUPPORT_EMAIL}</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyEmail()}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-slate-400 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                When reporting a hardware detection quirk, please mention your device model, operating system, and browser version.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
