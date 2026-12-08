import { resolveMediaUrl } from '../../../../utils/media';

export const AboutSection = ({ section, theme }) => {
  const { description = '', imageUrl = '' } = section.data || {};
  const resolvedImage = resolveMediaUrl(imageUrl);

  return (
    <section
      className="rounded-2xl border border-slate-200/80 p-6 sm:p-8"
      style={{ backgroundColor: theme.surfaceColor, color: theme.textColor }}
    >
      <h2 className="text-2xl font-bold tracking-tight">{section.title}</h2>
      <div
        className={`mt-5 grid gap-6 ${
          resolvedImage ? 'md:grid-cols-12 items-center' : 'grid-cols-1'
        }`}
      >
        <div className={resolvedImage ? 'md:col-span-7' : ''}>
          <p className="whitespace-pre-line text-base leading-relaxed opacity-85">
            {description || 'No event description provided yet.'}
          </p>
        </div>
        {resolvedImage && (
          <div className="md:col-span-5">
            <img
              src={resolvedImage}
              alt={section.title}
              className="h-56 w-full rounded-xl object-cover border border-slate-200/60"
            />
          </div>
        )}
      </div>
    </section>
  );
};
