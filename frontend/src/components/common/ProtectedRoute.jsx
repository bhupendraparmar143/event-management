import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../features/auth/context/AuthContext';
import { ROUTES } from '../../constants/routes';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import { extractApiErrorMessage } from '../../utils/error';

export const ProtectedRoute = () => {
  const { isAuthenticated, isLoading, isError, error, refetchOrganization, clearAuthSession } =
    useAuth();
  const location = useLocation();

  if (isLoading) {
    return <Spinner fullPage label="Loading organization workspace..." />;
  }

  if (isError && !isAuthenticated) {
    const status = error?.response?.status;
    if (status === 401 || status === 403) {
      clearAuthSession();
      return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md">
          <ErrorState
            title="Could not verify session"
            message={extractApiErrorMessage(error)}
            onRetry={refetchOrganization}
          />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  return <Outlet />;
};
