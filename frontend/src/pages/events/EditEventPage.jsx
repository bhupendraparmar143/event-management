import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { eventsApi } from '../../features/events/api/eventsApi';
import { EventWizardForm } from '../../features/events/components/EventWizardForm';
import { ROUTES, buildEventRoute } from '../../constants/routes';
import { Spinner } from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { extractApiErrorMessage } from '../../utils/error';

export const EditEventPage = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: event, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['events', eventId],
    queryFn: () => eventsApi.getById(eventId)
  });

  const updateMutation = useMutation({
    mutationFn: (payload) => eventsApi.update(eventId, payload),
    onSuccess: (updated) => {
      toast.success('Event updated successfully');
      queryClient.setQueryData(['events', eventId], updated);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate(buildEventRoute(ROUTES.EVENT_DETAIL, eventId), { replace: true });
    },
    onError: (err) => {
      toast.error(extractApiErrorMessage(err));
    }
  });

  if (isLoading) {
    return <Spinner className="py-20" label="Loading event details..." />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Could not load event"
        message={extractApiErrorMessage(error)}
        onRetry={refetch}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={buildEventRoute(ROUTES.EVENT_DETAIL, eventId)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Event Workspace
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Edit Event: {event.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Update schedule, venue, organizer details, capacity, or branding media.
        </p>
      </div>

      <EventWizardForm
        initialValues={event}
        onSubmitPayload={(payload) => updateMutation.mutate(payload)}
        isSubmitting={updateMutation.isPending}
        submitLabel="Save Changes"
      />
    </div>
  );
};
