import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export const Spinner = ({ label = 'Loading...', className = '', fullPage = false }) => {
  const content = (
    <div className={cn('flex flex-col items-center justify-center gap-2.5 text-slate-500', className)}>
      <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
      {label && <p className="text-sm font-medium">{label}</p>}
    </div>
  );

  if (fullPage) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        {content}
      </div>
    );
  }

  return content;
};
