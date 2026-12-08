import { Award, ExternalLink } from 'lucide-react';
import { resolveMediaUrl } from '../../../../utils/media';

export const SponsorsSection = ({ section, theme }) => {
  const items = Array.isArray(section.data?.items) ? section.data.items : [];

  return (
    <section
      className="rounded-2xl border border-slate-200/80 p-6 sm:p-8"
      style={{ backgroundColor: theme.surfaceColor, color: theme.textColor }}
    >
      <h2 className="text-2xl font-bold tracking-tight">{section.title}</h2>

      {items.length === 0 ? (
        <p className="mt-4 text-sm opacity-70">Sponsorship details coming soon.</p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((sponsor, idx) => {
            const logo = resolveMediaUrl(sponsor.logoUrl);
            return (
              <div
                key={idx}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/70 p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {logo ? (
                    <img
                      src={logo}
                      alt={sponsor.name}
                      className="h-12 w-12 rounded-lg object-contain border border-slate-200 bg-white p-1"
                    />
                  ) : (
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: theme.accentColor }}
                    >
                      <Award className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {sponsor.name || 'Sponsor'}
                    </p>
                    {sponsor.tier && (
                      <p className="text-xs font-medium opacity-70">{sponsor.tier}</p>
                    )}
                  </div>
                </div>
                {sponsor.websiteUrl && (
                  <a
                    href={sponsor.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-lg p-1.5 opacity-70 hover:opacity-100"
                    aria-label={`Visit ${sponsor.name}`}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
