import { Link, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { publicEventApi } from '../../features/publicEvent/api/publicEventApi';
import { TicketPassCard } from '../../features/publicEvent/components/TicketPassCard';
import { Spinner } from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { extractApiErrorMessage } from '../../utils/error';

export const RegistrationConfirmationPage = () => {
  const { slug, registrationCode } = useParams();
  const location = useLocation();
  const initialData = location.state?.confirmation || null;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['confirmation', registrationCode],
    queryFn: () => publicEventApi.getConfirmation(registrationCode),
    initialData: initialData || undefined,
    enabled: !initialData
  });

  if (isLoading) {
    return <Spinner fullPage label="Loading registration confirmation..." />;
  }

  if (isError || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md">
          <ErrorState
            title="Confirmation not found"
            message={extractApiErrorMessage(error)}
            onRetry={refetch}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="print:hidden">
          <Link
            to={`/event/${slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Event Page
          </Link>
        </div>

        <TicketPassCard registration={data.registration} event={data.event} />
      </div>
    </div>
  );
};
