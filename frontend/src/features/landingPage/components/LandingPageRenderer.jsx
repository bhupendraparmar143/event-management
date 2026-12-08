import { Sparkles, CalendarDays, MapPin } from 'lucide-react';
import { AboutSection } from './sections/AboutSection';
import { ScheduleSection } from './sections/ScheduleSection';
import { SpeakersSection } from './sections/SpeakersSection';
import { SponsorsSection } from './sections/SponsorsSection';
import { VenueSection } from './sections/VenueSection';
import { FaqsSection } from './sections/FaqsSection';
import { ContactSection } from './sections/ContactSection';
import { resolveMediaUrl } from '../../../utils/media';

const SECTION_COMPONENT_MAP = {
  about: AboutSection,
  schedule: ScheduleSection,
  speakers: SpeakersSection,
  sponsors: SponsorsSection,
  venue: VenueSection,
  faqs: FaqsSection,
  contact: ContactSection
};

export const LandingPageRenderer = ({
  config,
  event = null,
  onCtaClick = null,
  registrationSlot = null
}) => {
  if (!config) return null;

  const theme = {
    primaryColor: config.theme?.primaryColor || '#4f46e5',
    accentColor: config.theme?.accentColor || '#0ea5e9',
    backgroundColor: config.theme?.backgroundColor || '#f8fafc',
    surfaceColor: config.theme?.surfaceColor || '#ffffff',
    textColor: config.theme?.textColor || '#0f172a',
    fontFamily: config.theme?.fontFamily || 'Inter',
    layoutStyle: config.theme?.layoutStyle || 'modern',
    heroStyle: config.theme?.heroStyle || 'banner',
    buttonRadius: config.theme?.buttonRadius || 'rounded-lg'
  };

  const hero = config.hero || {};
  const highlights = config.highlights || [];
  const visibleSections = [...(config.sections || [])]
    .filter((s) => s.visible !== false)
    .sort((a, b) => a.order - b.order);

  const bannerUrl = resolveMediaUrl(hero.bannerUrl || event?.bannerUrl);
  const logoUrl = resolveMediaUrl(event?.logoUrl);

  const containerWidth =
    theme.layoutStyle === 'minimal' ? 'max-w-4xl' : 'max-w-5xl';

  return (
    <div
      className="min-h-full w-full py-8 px-4 sm:px-6"
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
        fontFamily: `'${theme.fontFamily}', system-ui, sans-serif`
      }}
    >
      <div className={`mx-auto ${containerWidth} space-y-6`}>
        {/* Hero */}
        {theme.heroStyle === 'split' ? (
          <header
            className="overflow-hidden rounded-2xl border border-slate-200/80 p-6 sm:p-10 grid gap-6 md:grid-cols-12 items-center"
            style={{ backgroundColor: theme.surfaceColor }}
          >
            <div className="md:col-span-7 space-y-4">
              {event && (
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: theme.primaryColor }}>
                  <span>{event.category}</span>
                  <span>&middot;</span>
                  <span className="capitalize">{event.mode}</span>
                </div>
              )}
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                {hero.heading}
              </h1>
              {hero.subheading && (
                <p className="text-base opacity-80 leading-relaxed">{hero.subheading}</p>
              )}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onCtaClick || undefined}
                  className={`inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-90 cursor-pointer ${theme.buttonRadius}`}
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  {hero.ctaText || 'Register Now'}
                </button>
              </div>
            </div>

            <div className="md:col-span-5">
              {bannerUrl ? (
                <img
                  src={bannerUrl}
                  alt={hero.heading}
                  className="h-56 w-full rounded-xl object-cover border border-slate-200"
                />
              ) : (
                <div
                  className="flex h-56 w-full items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  <CalendarDays className="h-12 w-12 opacity-80" />
                </div>
              )}
            </div>
          </header>
        ) : theme.heroStyle === 'centered' ? (
          <header
            className="overflow-hidden rounded-2xl border border-slate-200/80 px-6 py-12 text-center sm:px-12"
            style={{ backgroundColor: theme.surfaceColor }}
          >
            {logoUrl && (
              <img
                src={logoUrl}
                alt="Event logo"
                className="mx-auto mb-4 h-16 w-16 rounded-2xl object-cover border border-slate-200"
              />
            )}
            <h1 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
              {hero.heading}
            </h1>
            {hero.subheading && (
              <p className="mx-auto mt-3 max-w-xl text-base opacity-80">
                {hero.subheading}
              </p>
            )}
            <div className="mt-6">
              <button
                type="button"
                onClick={onCtaClick || undefined}
                className={`inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-90 cursor-pointer ${theme.buttonRadius}`}
                style={{ backgroundColor: theme.primaryColor }}
              >
                {hero.ctaText || 'Register Now'}
              </button>
            </div>
            {bannerUrl && (
              <img
                src={bannerUrl}
                alt={hero.heading}
                className="mt-8 h-60 w-full rounded-xl object-cover border border-slate-200"
              />
            )}
          </header>
        ) : (
          <header
            className="overflow-hidden rounded-2xl border border-slate-200/80"
            style={{ backgroundColor: theme.surfaceColor }}
          >
            {bannerUrl ? (
              <img
                src={bannerUrl}
                alt={hero.heading}
                className="h-56 w-full object-cover sm:h-72"
              />
            ) : (
              <div
                className="h-28 w-full"
                style={{ backgroundColor: theme.primaryColor }}
              />
            )}
            <div className="p-6 sm:p-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                {event && (
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: theme.primaryColor }}>
                    <span>{event.category}</span>
                    <span>&middot;</span>
                    <span className="inline-flex items-center gap-1 capitalize">
                      <MapPin className="h-3.5 w-3.5" />
                      {event.mode}
                    </span>
                  </div>
                )}
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  {hero.heading}
                </h1>
                {hero.subheading && (
                  <p className="text-base opacity-80 max-w-2xl">{hero.subheading}</p>
                )}
              </div>

              <button
                type="button"
                onClick={onCtaClick || undefined}
                className={`shrink-0 inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-90 cursor-pointer ${theme.buttonRadius}`}
                style={{ backgroundColor: theme.primaryColor }}
              >
                {hero.ctaText || 'Register Now'}
              </button>
            </div>
          </header>
        )}

        {/* Highlights */}
        {highlights.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {highlights.map((hl) => (
              <div
                key={hl.id}
                className="rounded-xl border border-slate-200/80 p-5"
                style={{ backgroundColor: theme.surfaceColor }}
              >
                <div
                  className="mb-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: theme.accentColor }}
                >
                  <Sparkles className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold">{hl.title}</h3>
                {hl.description && (
                  <p className="mt-1 text-xs leading-relaxed opacity-75">
                    {hl.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Dynamic Sections */}
        {visibleSections.map((section) => {
          const SectionComponent = SECTION_COMPONENT_MAP[section.type];
          if (!SectionComponent) return null;
          return <SectionComponent key={section.id} section={section} theme={theme} />;
        })}

        {/* Registration Slot (used in Phase 5 Public Page) */}
        {registrationSlot}
      </div>
    </div>
  );
};
