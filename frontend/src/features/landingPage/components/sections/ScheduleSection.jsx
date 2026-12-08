import { Clock, User } from 'lucide-react';

export const ScheduleSection = ({ section, theme }) => {
  const items = Array.isArray(section.data?.items) ? section.data.items : [];

  return (
    <section
      className="rounded-2xl border border-slate-200/80 p-6 sm:p-8"
      style={{ backgroundColor: theme.surfaceColor, color: theme.textColor }}
    >
      <h2 className="text-2xl font-bold tracking-tight">{section.title}</h2>

      {items.length === 0 ? (
        <p className="mt-4 text-sm opacity-70">Schedule details will be announced soon.</p>
      ) : (
        <div className="mt-6 space-y-4">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="flex flex-col gap-3 rounded-xl border border-slate-200/70 p-4 sm:flex-row sm:items-start"
            >
              <div
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white w-fit"
                style={{ backgroundColor: theme.primaryColor }}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{item.time || 'TBA'}</span>
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold">{item.title || 'Session'}</h3>
                {item.speaker && (
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-medium opacity-75">
                    <User className="h-3.5 w-3.5" />
                    <span>{item.speaker}</span>
                  </p>
                )}
                {item.description && (
                  <p className="mt-1.5 text-sm opacity-80">{item.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
