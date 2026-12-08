import { BrandLogo } from '../components/common/BrandLogo';
import { CheckCircle2 } from 'lucide-react';

const HIGHLIGHTS = [
  'Isolated multi-tenant workspace for every organization',
  'No-code public event landing page builder',
  'Dynamic registration forms & atomic ticket capacities',
  'Participant management, analytics & instant CSV export'
];

export const AuthLayout = ({ title, subtitle, children }) => {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-12">
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-4 flex-col justify-between border-r border-slate-200 bg-white p-10">
        <div>
          <BrandLogo />
          <div className="mt-12">
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 border border-indigo-100">
              Multi-Tenant SaaS Platform
            </span>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              Launch and manage event registrations with confidence.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Create customizable event landing pages, collect tailored participant data, and monitor registrations from one unified workspace.
            </p>
          </div>

          <ul className="mt-8 space-y-4">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-slate-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-400">
          EventFlow Platform &middot; Secure Tenant Isolation
        </p>
      </div>

      <div className="flex min-h-screen flex-col justify-center px-4 py-10 sm:px-6 lg:col-span-7 xl:col-span-8 lg:px-12">
        <div className="mx-auto w-full max-w-lg">
          <div className="mb-8 lg:hidden">
            <BrandLogo />
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
