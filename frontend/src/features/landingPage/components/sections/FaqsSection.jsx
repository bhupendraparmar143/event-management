import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export const FaqsSection = ({ section, theme }) => {
  const items = Array.isArray(section.data?.items) ? section.data.items : [];
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section
      className="rounded-2xl border border-slate-200/80 p-6 sm:p-8"
      style={{ backgroundColor: theme.surfaceColor, color: theme.textColor }}
    >
      <h2 className="text-2xl font-bold tracking-tight">{section.title}</h2>

      {items.length === 0 ? (
        <p className="mt-4 text-sm opacity-70">No FAQs added yet.</p>
      ) : (
        <div className="mt-5 divide-y divide-slate-200/70">
          {items.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={idx} className="py-3.5">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left font-medium cursor-pointer"
                >
                  <span className="text-sm sm:text-base">{faq.question || 'Question'}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-sm leading-relaxed opacity-80">
                    {faq.answer || ''}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
