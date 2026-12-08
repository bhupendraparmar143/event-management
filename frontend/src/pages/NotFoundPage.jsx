import { Link } from 'react-router-dom';
import { ROUTES } from '../constants/routes';
import { Button } from '../components/ui/Button';

export const NotFoundPage = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
    <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">404</p>
    <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
      Page not found
    </h1>
    <p className="mt-2 max-w-md text-sm text-slate-600">
      The page you are looking for does not exist or has been moved.
    </p>
    <Link to={ROUTES.DASHBOARD} className="mt-6">
      <Button>Go to Dashboard</Button>
    </Link>
  </div>
);
