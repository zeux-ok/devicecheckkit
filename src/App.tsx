import { useCallback, useEffect, useState } from 'react';
import {
  Droplets,
  Monitor,
  Mic,
  Gauge,
  Keyboard,
  Sun,
  Moon,
} from 'lucide-react';
import {
  DEFAULT_TOOL,
  SITE_NAME,
  TOOL_ORDER,
  TOOLS_DATA,
  getCanonicalUrl,
  isValidToolSlug,
} from './data/seoContent';
import type { ToolSlug } from './data/seoContent';
import { BrandLogo } from './components/BrandLogo';
import { WaterEjectTool } from './components/tools/WaterEjectTool';
import { ScreenTestTool } from './components/tools/ScreenTestTool';
import { MicAudioTool } from './components/tools/MicAudioTool';
import { RefreshRateTool } from './components/tools/RefreshRateTool';
import { KeyMouseTool } from './components/tools/KeyMouseTool';
import { SeoGuideSection } from './components/SeoGuideSection';
import { Footer } from './components/Footer';
import { LegalModal } from './components/LegalModal';
import type { LegalModalType } from './components/LegalModal';

const TOOL_ICONS: Record<ToolSlug, typeof Droplets> = {
  'water-eject': Droplets,
  'screen-test': Monitor,
  'mic-audio-test': Mic,
  'hz-test': Gauge,
  'key-mouse-test': Keyboard,
};

function readInitialRoute(): { tool: ToolSlug; hasExplicitParam: boolean } {
  if (typeof window === 'undefined') {
    return { tool: DEFAULT_TOOL, hasExplicitParam: false };
  }
  const params = new URLSearchParams(window.location.search);
  const param = params.get('tool');
  if (isValidToolSlug(param)) {
    return { tool: param, hasExplicitParam: true };
  }
  return { tool: DEFAULT_TOOL, hasExplicitParam: false };
}

function readInitialDark(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const stored = window.localStorage.getItem('dck-theme');
    if (stored === 'light') return false;
    if (stored === 'dark') return true;
  } catch {
    // Ignore storage access errors
  }
  return true;
}

function setMetaTag(selector: string, attribute: string, value: string) {
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    if (selector.includes('property=')) {
      const match = selector.match(/property="([^"]+)"/);
      if (match) el.setAttribute('property', match[1]);
    } else if (selector.includes('name=')) {
      const match = selector.match(/name="([^"]+)"/);
      if (match) el.setAttribute('name', match[1]);
    }
    document.head.appendChild(el);
  }
  el.setAttribute(attribute, value);
}

export default function App() {
  const initial = readInitialRoute();
  const [activeTool, setActiveTool] = useState<ToolSlug>(initial.tool);
  const [hasExplicitParam, setHasExplicitParam] = useState<boolean>(initial.hasExplicitParam);
  const [isDark, setIsDark] = useState<boolean>(readInitialDark);
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);

  const currentData = TOOLS_DATA[activeTool];

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#080D14' : '#F8FAFC');
    }
    try {
      window.localStorage.setItem('dck-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage access errors
    }
  }, [isDark]);

  // Dynamic SEO metadata, canonical URL, and FAQPage JSON-LD
  useEffect(() => {
    const canonical = getCanonicalUrl(activeTool, hasExplicitParam);
    document.title = currentData.metaTitle;
    setMetaTag('meta[name="description"]', 'content', currentData.metaDescription);
    setMetaTag('meta[property="og:url"]', 'content', canonical);
    setMetaTag('meta[property="og:title"]', 'content', currentData.metaTitle);
    setMetaTag('meta[property="og:description"]', 'content', currentData.metaDescription);
    setMetaTag('meta[name="twitter:title"]', 'content', currentData.metaTitle);
    setMetaTag('meta[name="twitter:description"]', 'content', currentData.metaDescription);

    let linkCanonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!linkCanonical) {
      linkCanonical = document.createElement('link');
      linkCanonical.setAttribute('rel', 'canonical');
      document.head.appendChild(linkCanonical);
    }
    linkCanonical.setAttribute('href', canonical);

    // Update FAQPage structured data
    const faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: currentData.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    };

    const existing = document.getElementById('ld-faqpage');
    if (existing) {
      existing.textContent = JSON.stringify(faqSchema);
    } else {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = 'ld-faqpage';
      script.textContent = JSON.stringify(faqSchema);
      document.head.appendChild(script);
    }
  }, [activeTool, hasExplicitParam, currentData]);

  // Browser back/forward navigation support
  useEffect(() => {
    const onPopState = () => {
      const route = readInitialRoute();
      setActiveTool(route.tool);
      setHasExplicitParam(route.hasExplicitParam);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleSelectTool = useCallback((slug: ToolSlug, scrollToTop = true) => {
    setActiveTool(slug);
    setHasExplicitParam(true);
    const nextUrl = `?tool=${slug}`;
    if (window.location.search !== nextUrl) {
      window.history.pushState({ tool: slug }, '', nextUrl);
    }
    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const renderActiveTool = () => {
    switch (activeTool) {
      case 'water-eject':
        return <WaterEjectTool />;
      case 'screen-test':
        return <ScreenTestTool />;
      case 'mic-audio-test':
        return <MicAudioTool />;
      case 'hz-test':
        return <RefreshRateTool />;
      case 'key-mouse-test':
        return <KeyMouseTool />;
      default:
        return <WaterEjectTool />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#080D14] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Compact Sticky Top Bar (3-zone contract, <=56px mobile height) */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/90 dark:bg-[#080D14]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          {/* Zone 1: Brand mark & single-line wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setActiveTool(DEFAULT_TOOL);
              setHasExplicitParam(false);
              if (window.location.search) {
                window.history.pushState({ tool: DEFAULT_TOOL }, '', '/');
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            <BrandLogo size={28} />
            <span>{SITE_NAME}</span>
          </a>

          {/* Zone 2: Desktop Single-Line Tool Switcher */}
          <nav
            aria-label="Diagnostic tools"
            className="hidden md:flex items-center gap-1 lg:gap-2 overflow-x-auto no-scrollbar"
          >
            {TOOL_ORDER.map((slug) => {
              const item = TOOLS_DATA[slug];
              const active = activeTool === slug;
              return (
                <a
                  key={slug}
                  href={`?tool=${slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleSelectTool(slug, false);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`relative px-3 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.navLabel}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-3 right-3 -bottom-[11px] sm:-bottom-[13px] h-0.5 rounded-full bg-emerald-500"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle */}
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="min-w-[40px] min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0F1722] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 flex items-center justify-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Mobile Single-Tap Tool Switcher (scrolls naturally to respect 15% mobile sticky cap) */}
      <nav
        aria-label="Mobile diagnostic tools"
        className="md:hidden border-b border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B111A] overflow-x-auto no-scrollbar"
      >
        <div className="flex items-center gap-2 px-4 py-2.5 min-w-max">
          {TOOL_ORDER.map((slug) => {
            const item = TOOLS_DATA[slug];
            const Icon = TOOL_ICONS[slug];
            const active = activeTool === slug;
            return (
              <a
                key={slug}
                href={`?tool=${slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleSelectTool(slug, false);
                }}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-300'
                    : 'bg-slate-50 dark:bg-[#0F1722] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.navLabel}</span>
              </a>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-4">
        {/* Hidden-by-default top ad slot */}
        <div
          id="ad-slot-top"
          data-ad-slot="top-banner"
          aria-hidden="true"
          className="hidden mb-6"
        >
          <div className="min-h-[90px] w-full flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800" />
        </div>

        {/* Hero Heading */}
        <div className="max-w-3xl mb-8">
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-tight">
            {currentData.heroTitle}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            {currentData.heroSubtitle}
          </p>
        </div>

        {/* Active Diagnostic Tool */}
        {renderActiveTool()}

        {/* Hidden-by-default in-content ad slot */}
        <div
          id="ad-slot-mid"
          data-ad-slot="mid-rectangle"
          aria-hidden="true"
          className="hidden my-8"
        >
          <div className="min-h-[120px] w-full flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800" />
        </div>

        {/* Tool-Specific Troubleshooting Guide & FAQ Accordion */}
        <SeoGuideSection tool={currentData} />
      </main>

      <Footer
        activeTool={activeTool}
        onSelectTool={(slug) => handleSelectTool(slug, true)}
        onOpenLegal={setLegalModal}
      />

      <LegalModal activeModal={legalModal} onClose={() => setLegalModal(null)} />
    </div>
  );
}
