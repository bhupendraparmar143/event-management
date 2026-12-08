import { CalendarCheck2 } from 'lucide-react';
import { APP_NAME } from '../../constants/app';
import { cn } from '../../utils/cn';

export const BrandLogo = ({ className = '', showText = true }) => (
  <div className={cn('inline-flex items-center gap-2.5', className)}>
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
      <CalendarCheck2 className="h-5 w-5" />
    </div>
    {showText && (
      <span className="text-lg font-bold tracking-tight text-slate-900">
        {APP_NAME}
      </span>
    )}
  </div>
);
