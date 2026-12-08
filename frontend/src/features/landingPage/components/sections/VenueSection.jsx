import { MapPin, ExternalLink } from 'lucide-react';

export const VenueSection = ({ section, theme }) => {
  const {
    venueName = '',
    address = '',
    instructions = '',
    mapLink = ''
  } = section.data || {};

  return (
    <section
      className="rounded-2xl border border-slate-200/80 p-6 sm:p-8"
      style={{ backgroundColor: theme.surfaceColor, color: theme.textColor }}
    >
      <h2 className="text-2xl font-bold tracking-tight">{section.title}</h2>
      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white"
            style={{ backgroundColor: theme.primaryColor }}
          >
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold">{venueName || 'Venue Details'}</h3>
            {address && <p className="mt-1 text-sm opacity-85">{address}</p>}
            {instructions && (
              <p className="mt-2 text-sm opacity-75">{instructions}</p>
            )}
          </div>
        </div>

        {mapLink && (
          <a
            href={mapLink}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white shrink-0 w-fit ${theme.buttonRadius}`}
            style={{ backgroundColor: theme.primaryColor }}
          >
            <span>Open Map</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </section>
  );
};
