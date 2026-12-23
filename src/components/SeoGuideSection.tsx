import { useState } from 'react';
import { ChevronDown, CheckCircle2 } from 'lucide-react';
import type { ToolSeoData } from '../data/seoContent';

interface SeoGuideSectionProps {
  tool: ToolSeoData;
}

export function SeoGuideSection({ tool }: SeoGuideSectionProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <section
      aria-labelledby="tool-guide-heading"
      className="mt-14 pt-12 border-t border-slate-200 dark:border-slate-800/90 space-y-12"
    >
      {/* Troubleshooting & Buyer Inspection Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <article className="lg:col-span-8 space-y-6 max-w-3xl">
          <h2
            id="tool-guide-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
          >
            {tool.guideTitle}
          </h2>

          {tool.guideSections.map((section) => (
            <div key={section.heading} className="space-y-3">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {section.heading}
              </h3>
              {section.paragraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-300"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          ))}
        </article>

        {/* Practical Inspection Checklist */}
        <aside className="lg:col-span-4 bg-white dark:bg-[#0F1722] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {tool.checklistTitle}
          </h3>
          <ul className="space-y-3">
            {tool.checklistItems.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300 leading-snug"
              >
                <CheckCircle2
                  className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {/* Collapsible FAQ Accordion (synced with FAQPage JSON-LD) */}
      <div className="space-y-5 max-w-4xl">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-[#0F1722] overflow-hidden">
          {tool.faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full min-h-[56px] px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
