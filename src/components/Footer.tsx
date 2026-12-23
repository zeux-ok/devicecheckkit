import { BrandLogo } from './BrandLogo';
import { SITE_NAME, SITE_TAGLINE, TOOL_ORDER, TOOLS_DATA } from '../data/seoContent';
import type { ToolSlug } from '../data/seoContent';
import type { LegalModalType } from './LegalModal';

interface FooterProps {
  activeTool: ToolSlug;
  onSelectTool: (slug: ToolSlug) => void;
  onOpenLegal: (modal: Exclude<LegalModalType, null>) => void;
}

export function Footer({ activeTool, onSelectTool, onOpenLegal }: FooterProps) {
  return (
    <footer className="mt-16 border-t border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0B111A]">
      {/* Hidden-by-default footer ad slot (enable later without layout shift) */}
      <div
        id="ad-slot-footer"
        data-ad-slot="footer-leaderboard"
        aria-hidden="true"
        className="hidden max-w-6xl mx-auto px-4 sm:px-6 pt-6"
      >
        <div className="min-h-[90px] w-full flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800" />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-slate-200 dark:border-slate-800/80">
          <div className="md:col-span-5 space-y-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onSelectTool('water-eject');
              }}
              className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50"
            >
              <BrandLogo size={26} />
              <span>{SITE_NAME}</span>
            </a>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm leading-relaxed">
              {SITE_TAGLINE}. Runs 100% locally inside your browser with zero uploads or tracking.
            </p>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-200">
              Diagnostic Tools
            </h3>
            <ul className="space-y-2 text-sm">
              {TOOL_ORDER.map((slug) => {
                const tool = TOOLS_DATA[slug];
                const isActive = activeTool === slug;
                return (
                  <li key={slug}>
                    <a
                      href={`?tool=${slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectTool(slug);
                      }}
                      className={`transition-colors ${
                        isActive
                          ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {tool.shortTitle}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-200">
              Information
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('about')}
                  className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('contact')}
                  className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <p>&copy; 2027 {SITE_NAME}. All diagnostics execute locally in your browser.</p>
          <p className="font-mono">devicecheckkit.examphotokit.workers.dev</p>
        </div>
      </div>
    </footer>
  );
}
