import { cn } from '../../utils/cn';

export const Card = ({ children, className = '' }) => (
  <div
    className={cn(
      'rounded-xl border border-slate-200 bg-white shadow-xs',
      className
    )}
  >
    {children}
  </div>
);

export const CardHeader = ({ title, description, action, className = '' }) => (
  <div
    className={cn(
      'flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 px-6 py-4',
      className
    )}
  >
    <div>
      {title && <h3 className="text-base font-semibold text-slate-900">{title}</h3>}
      {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export const CardBody = ({ children, className = '' }) => (
  <div className={cn('px-6 py-5', className)}>{children}</div>
);
