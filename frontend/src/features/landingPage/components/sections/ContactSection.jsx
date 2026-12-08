import { Mail, Phone } from 'lucide-react';

export const ContactSection = ({ section, theme }) => {
  const { email = '', phone = '', note = '' } = section.data || {};

  return (
    <section
      className="rounded-2xl border border-slate-200/80 p-6 sm:p-8"
      style={{ backgroundColor: theme.surfaceColor, color: theme.textColor }}
    >
      <h2 className="text-2xl font-bold tracking-tight">{section.title}</h2>
      {note && <p className="mt-2 text-sm opacity-80">{note}</p>}

      <div className="mt-5 flex flex-wrap gap-6 text-sm">
        {email && (
          <a
            href={`mailto:${email}`}
            className="inline-flex items-center gap-2 font-medium hover:underline"
            style={{ color: theme.primaryColor }}
          >
            <Mail className="h-4 w-4" />
            <span>{email}</span>
          </a>
        )}
        {phone && (
          <a
            href={`tel:${phone}`}
            className="inline-flex items-center gap-2 font-medium hover:underline"
            style={{ color: theme.primaryColor }}
          >
            <Phone className="h-4 w-4" />
            <span>{phone}</span>
          </a>
        )}
      </div>
    </section>
  );
};
