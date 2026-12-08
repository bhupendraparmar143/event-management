import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { eventsApi } from '../../features/events/api/eventsApi';
import { EventWizardForm } from '../../features/events/components/EventWizardForm';
import { useAuth } from '../../features/auth/context/AuthContext';
import { ROUTES, buildEventRoute } from '../../constants/routes';
import { extractApiErrorMessage } from '../../utils/error';

export const CreateEventPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { organization } = useAuth();

  const createMutation = useMutation({
    mutationFn: eventsApi.create,
    onSuccess: (event) => {
      toast.success('Event created successfully');
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate(buildEventRoute(ROUTES.EVENT_DETAIL, event.id), { replace: true });
    },
    onError: (err) => {
      toast.error(extractApiErrorMessage(err));
    }
  });

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={ROUTES.EVENTS}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Create New Event
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete the steps below to configure your event details, capacity, and media.
        </p>
      </div>

      <EventWizardForm
        onSubmitPayload={(payload) => createMutation.mutate(payload)}
        isSubmitting={createMutation.isPending}
        submitLabel="Create Event"
        defaultOrganizerName={organization?.name || ''}
        defaultContactEmail={organization?.email || ''}
        defaultContactPhone={organization?.phone || ''}
      />
    </div>
  );
};
