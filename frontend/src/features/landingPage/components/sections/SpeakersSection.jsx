import { User } from 'lucide-react';
import { resolveMediaUrl } from '../../../../utils/media';

export const SpeakersSection = ({ section, theme }) => {
  const items = Array.isArray(section.data?.items) ? section.data.items : [];

  return (
    <section
      className="rounded-2xl border border-slate-200/80 p-6 sm:p-8"
      style={{ backgroundColor: theme.surfaceColor, color: theme.textColor }}
    >
      <h2 className="text-2xl font-bold tracking-tight">{section.title}</h2>

      {items.length === 0 ? (
        <p className="mt-4 text-sm opacity-70">Speakers will be revealed shortly.</p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((speaker, idx) => {
            const photo = resolveMediaUrl(speaker.photoUrl);
            return (
              <div
                key={idx}
                className="rounded-xl border border-slate-200/70 p-5 flex flex-col items-start gap-3"
              >
                <div className="flex items-center gap-3.5">
                  {photo ? (
                    <img
                      src={photo}
                      alt={speaker.name}
                      className="h-14 w-14 rounded-full object-cover border border-slate-200"
                    />
                  ) : (
                    <div
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: theme.primaryColor }}
                    >
                      <User className="h-6 w-6" />
                    </div>
                  )}
                  <div>
                    <h3 className="text-base font-semibold">{speaker.name || 'Guest Speaker'}</h3>
                    {(speaker.role || speaker.company) && (
                      <p className="text-xs font-medium opacity-75">
                        {[speaker.role, speaker.company].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
                {speaker.bio && (
                  <p className="text-sm leading-relaxed opacity-80">{speaker.bio}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
