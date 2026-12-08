import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Edit3,
  Mail,
  MapPin,
  Phone,
  Trash2,
  Ban,
  Users,
  LayoutTemplate,
  ClipboardList,
  Ticket,
  Globe,
  Copy,
  ExternalLink,
  Lock,
  Unlock,
  BarChart3
} from 'lucide-react';
import toast from 'react-hot-toast';
import { eventsApi } from '../../features/events/api/eventsApi';
import { EventAnalyticsSection } from '../../features/events/components/EventAnalyticsSection';
import { EventParticipantsTab } from '../../features/events/components/EventParticipantsTab';
import { ROUTES, buildEventRoute } from '../../constants/routes';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Spinner } from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { extractApiErrorMessage } from '../../utils/error';
import { resolveMediaUrl } from '../../utils/media';

const STATUS_BADGE = {
  published: { label: 'Published', variant: 'success' },
  draft: { label: 'Draft', variant: 'neutral' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
  taken_down: { label: 'Taken Down', variant: 'danger' }
};

export const EventDetailPage = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'participants'
  const [confirmAction, setConfirmAction] = useState(null); // 'cancel' | 'delete'

  const { data: event, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['events', eventId],
    queryFn: () => eventsApi.getById(eventId)
  });

  const analyticsQuery = useQuery({
    queryKey: ['eventAnalytics', eventId],
    queryFn: () => eventsApi.getAnalytics(eventId),
    enabled: Boolean(event)
  });

  const cancelMutation = useMutation({
    mutationFn: () => eventsApi.cancel(eventId),
    onSuccess: (updated) => {
      toast.success('Event cancelled');
      queryClient.setQueryData(['events', eventId], updated);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setConfirmAction(null);
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  const deleteMutation = useMutation({
    mutationFn: () => eventsApi.remove(eventId),
    onSuccess: () => {
      toast.success('Event deleted');
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate(ROUTES.EVENTS, { replace: true });
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  const publishMutation = useMutation({
    mutationFn: () =>
      event?.status === 'published'
        ? eventsApi.unpublish(eventId)
        : eventsApi.publish(eventId),
    onSuccess: (updated) => {
      toast.success(
        updated.status === 'published'
          ? 'Event is now live!'
          : 'Event moved back to draft'
      );
      queryClient.setQueryData(['events', eventId], updated);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  const regStatusMutation = useMutation({
    mutationFn: (open) => eventsApi.setRegistrationStatus(eventId, open),
    onSuccess: (updated) => {
      toast.success(
        updated.isRegistrationOpen ? 'Registrations reopened' : 'Registrations closed'
      );
      queryClient.setQueryData(['events', eventId], updated);
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  if (isLoading) {
    return <Spinner className="py-20" label="Loading event workspace..." />;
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

  const statusCfg = STATUS_BADGE[event.status] || STATUS_BADGE.draft;
  const analytics = analyticsQuery.data;

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link
            to={ROUTES.EVENTS}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Link>

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {event.title}
            </h1>
            <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
            <Badge variant="indigo">{event.category}</Badge>
          </div>

          <p className="mt-1 text-xs font-mono text-slate-500">
            Public Path: /event/{event.slug}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to={buildEventRoute(ROUTES.EVENT_LANDING_BUILDER, event.id)}>
            <Button size="sm">
              <LayoutTemplate className="h-4 w-4" />
              Landing Page
            </Button>
          </Link>

          <Link to={buildEventRoute(ROUTES.EVENT_FORM_BUILDER, event.id)}>
            <Button variant="secondary" size="sm">
              <ClipboardList className="h-4 w-4" />
              Registration Form
            </Button>
          </Link>

          <Link to={buildEventRoute(ROUTES.EVENT_TICKETS, event.id)}>
            <Button variant="secondary" size="sm">
              <Ticket className="h-4 w-4" />
              Tickets
            </Button>
          </Link>

          {event.status !== 'cancelled' && event.status !== 'taken_down' && (
            <>
              <Button
                variant={event.status === 'published' ? 'secondary' : 'primary'}
                size="sm"
                isLoading={publishMutation.isPending}
                onClick={() => publishMutation.mutate()}
              >
                <Globe className="h-4 w-4" />
                {event.status === 'published' ? 'Unpublish' : 'Publish Event'}
              </Button>

              <Button
                variant="secondary"
                size="sm"
                isLoading={regStatusMutation.isPending}
                onClick={() => regStatusMutation.mutate(!event.isRegistrationOpen)}
              >
                {event.isRegistrationOpen ? (
                  <>
                    <Lock className="h-4 w-4" />
                    Close Reg
                  </>
                ) : (
                  <>
                    <Unlock className="h-4 w-4" />
                    Reopen Reg
                  </>
                )}
              </Button>
            </>
          )}

          <Link to={buildEventRoute(ROUTES.EVENT_EDIT, event.id)}>
            <Button variant="secondary" size="sm">
              <Edit3 className="h-4 w-4" />
              Edit
            </Button>
          </Link>

          {event.status !== 'cancelled' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmAction('cancel')}
            >
              <Ban className="h-4 w-4" />
              Cancel
            </Button>
          )}

          <Button
            variant="danger"
            size="sm"
            onClick={() => setConfirmAction('delete')}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      {event.status === 'taken_down' && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <strong>Taken down by Platform Administrator:</strong>{' '}
          {event.takedownReason || 'Policy violation'}
        </div>
      )}

      {event.status === 'published' && (
        <Card>
          <CardBody className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between bg-emerald-50/50">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Public Event Page Live
              </p>
              <p className="mt-0.5 truncate font-mono text-sm text-slate-800">
                {`${window.location.origin}/event/${event.slug}`}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(
                    `${window.location.origin}/event/${event.slug}`
                  );
                  toast.success('Public link copied to clipboard');
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Link
              </Button>
              <Link to={`/event/${event.slug}`} target="_blank">
                <Button size="sm">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Public Page
                </Button>
              </Link>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Workspace Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'overview'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Overview &amp; Analytics
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('participants')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'participants'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="h-4 w-4" />
          Participants ({event.registeredCount})
        </button>
      </div>

      {activeTab === 'overview' ? (
        <div className="space-y-6">
          <EventAnalyticsSection analytics={analytics} />

          {event.bannerUrl && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <img
                src={resolveMediaUrl(event.bannerUrl)}
                alt={event.title}
                className="h-52 w-full object-cover"
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader title="Event Details" />
              <CardBody className="space-y-4">
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {event.description}
                </p>

                <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5 text-sm">
                    <CalendarDays className="mt-0.5 h-4 w-4 text-indigo-600" />
                    <div>
                      <p className="text-xs text-slate-500">Event Date</p>
                      <p className="font-medium text-slate-900">
                        {new Date(event.eventDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 text-sm">
                    <Clock className="mt-0.5 h-4 w-4 text-indigo-600" />
                    <div>
                      <p className="text-xs text-slate-500">Timings</p>
                      <p className="font-medium text-slate-900">
                        {event.startTime} – {event.endTime}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 text-sm">
                    <MapPin className="mt-0.5 h-4 w-4 text-indigo-600" />
                    <div>
                      <p className="text-xs text-slate-500 capitalize">
                        {event.mode} Location
                      </p>
                      <p className="font-medium text-slate-900">{event.venue}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 text-sm">
                    <Users className="mt-0.5 h-4 w-4 text-indigo-600" />
                    <div>
                      <p className="text-xs text-slate-500">Capacity</p>
                      <p className="font-medium text-slate-900">
                        {event.registeredCount} registered
                        {event.maxCapacity ? ` / ${event.maxCapacity} max` : ' (Unlimited)'}
                      </p>
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Organizer & Contact" />
              <CardBody className="space-y-4">
                <div className="flex items-center gap-3">
                  {event.logoUrl && (
                    <img
                      src={resolveMediaUrl(event.logoUrl)}
                      alt={event.organizerDetails?.name}
                      className="h-12 w-12 rounded-xl border border-slate-200 object-cover"
                    />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {event.organizerDetails?.name}
                    </p>
                    {event.organizerDetails?.bio && (
                      <p className="mt-0.5 text-xs text-slate-600">
                        {event.organizerDetails.bio}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3 text-sm text-slate-600">
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-slate-400" />
                    <span>{event.contactInfo?.email}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span>{event.contactInfo?.phone}</span>
                  </p>
                </div>
              </CardBody>
            </Card>
          </div>
        </div>
      ) : (
        <EventParticipantsTab
          eventId={event.id}
          eventSlug={event.slug}
          tickets={analytics?.ticketBreakdown || []}
        />
      )}

      <ConfirmDialog
        isOpen={confirmAction === 'cancel'}
        title="Cancel this event?"
        description="Cancelling will close registrations and mark the event as cancelled."
        confirmLabel="Cancel Event"
        variant="danger"
        isLoading={cancelMutation.isPending}
        onConfirm={() => cancelMutation.mutate()}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmDialog
        isOpen={confirmAction === 'delete'}
        title="Delete event permanently?"
        description={`"${event.title}" and all its configuration and participant records will be permanently removed.`}
        confirmLabel="Delete Permanently"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
};
