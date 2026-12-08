import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CalendarDays,
  CalendarCheck,
  Users,
  Clock,
  History,
  Plus,
  ArrowRight,
  MapPin
} from 'lucide-react';
import { useAuth } from '../../features/auth/context/AuthContext';
import { dashboardApi } from '../../features/dashboard/api/dashboardApi';
import { ROUTES, buildEventRoute } from '../../constants/routes';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Spinner } from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { EmptyState } from '../../components/ui/EmptyState';
import { extractApiErrorMessage } from '../../utils/error';

const STATUS_BADGE = {
  published: { label: 'Published', variant: 'success' },
  draft: { label: 'Draft', variant: 'neutral' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
  taken_down: { label: 'Taken Down', variant: 'danger' }
};

export const DashboardPage = () => {
  const { organization } = useAuth();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: dashboardApi.getOverview
  });

  if (isLoading) {
    return <Spinner className="py-20" label="Loading organization dashboard..." />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Unable to load dashboard"
        message={extractApiErrorMessage(error)}
        onRetry={refetch}
      />
    );
  }

  const { stats, upcomingEvents = [], pastEvents = [], recentRegistrations = [] } = data;

  const statCards = [
    {
      label: 'Total Events Created',
      value: stats.totalEvents,
      icon: CalendarDays,
      accent: 'bg-indigo-50 text-indigo-600'
    },
    {
      label: 'Active Published Events',
      value: stats.activeEvents,
      icon: CalendarCheck,
      accent: 'bg-emerald-50 text-emerald-600'
    },
    {
      label: 'Total Registrations',
      value: stats.totalRegistrations,
      icon: Users,
      accent: 'bg-blue-50 text-blue-600'
    },
    {
      label: 'Upcoming Events',
      value: stats.upcomingEventsCount,
      icon: Clock,
      accent: 'bg-amber-50 text-amber-600'
    },
    {
      label: 'Past Events',
      value: stats.pastEventsCount,
      icon: History,
      accent: 'bg-slate-100 text-slate-600'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {organization?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor your events, registrations, and upcoming schedule in real time.
          </p>
        </div>

        <Link to={ROUTES.EVENT_CREATE}>
          <Button size="lg">
            <Plus className="h-4 w-4" />
            Create Event
          </Button>
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardBody className="flex items-center gap-3.5 p-5">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${item.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-slate-500">
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-2xl font-bold text-slate-900">
                    {item.value}
                  </p>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>

      {/* Upcoming & Past Events */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Upcoming Events"
            description="Scheduled events starting today or later"
            action={
              <Link
                to={ROUTES.EVENTS}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <CardBody>
            {upcomingEvents.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No upcoming events"
                description="Create your first event to build a landing page and accept registrations."
                action={
                  <Link to={ROUTES.EVENT_CREATE}>
                    <Button size="sm">
                      <Plus className="h-4 w-4" />
                      Create Event
                    </Button>
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingEvents.map((ev) => {
                  const statusCfg = STATUS_BADGE[ev.status] || STATUS_BADGE.draft;
                  return (
                    <Link
                      key={ev.id}
                      to={buildEventRoute(ROUTES.EVENT_DETAIL, ev.id)}
                      className="flex items-center justify-between gap-4 py-3.5 transition-colors hover:bg-slate-50/80 -mx-2 px-2 rounded-lg"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {ev.title}
                          </p>
                          <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
                        </div>
                        <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                          <span>{new Date(ev.eventDate).toLocaleDateString()}</span>
                          <span>&middot;</span>
                          <span className="inline-flex items-center gap-1 capitalize">
                            <MapPin className="h-3 w-3" />
                            {ev.mode}
                          </span>
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold text-slate-900">
                          {ev.registeredCount}
                        </p>
                        <p className="text-xs text-slate-500">registered</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Past Events"
            description="Completed events hosted by your organization"
          />
          <CardBody>
            {pastEvents.length === 0 ? (
              <EmptyState
                icon={History}
                title="No past events yet"
                description="Completed events will appear here automatically after their scheduled date."
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {pastEvents.map((ev) => {
                  const statusCfg = STATUS_BADGE[ev.status] || STATUS_BADGE.draft;
                  return (
                    <Link
                      key={ev.id}
                      to={buildEventRoute(ROUTES.EVENT_DETAIL, ev.id)}
                      className="flex items-center justify-between gap-4 py-3.5 transition-colors hover:bg-slate-50/80 -mx-2 px-2 rounded-lg"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {ev.title}
                          </p>
                          <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {new Date(ev.eventDate).toLocaleDateString()} &middot; {ev.category}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold text-slate-900">
                          {ev.registeredCount}
                        </p>
                        <p className="text-xs text-slate-500">attendees</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Recent Registrations */}
      <Card>
        <CardHeader
          title="Recent Registrations"
          description="Latest participant signups across your events"
        />
        <CardBody>
          {recentRegistrations.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No registrations yet"
              description="Once you publish an event and share its public link, participant registrations will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead>
                  <tr className="text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-4">Participant</th>
                    <th className="py-2.5 px-4">Event</th>
                    <th className="py-2.5 px-4">Ticket</th>
                    <th className="py-2.5 px-4">Registration ID</th>
                    <th className="py-2.5 pl-4 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentRegistrations.map((reg) => (
                    <tr key={reg.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-slate-900">{reg.participantName}</p>
                        <p className="text-xs text-slate-500">{reg.participantEmail}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {reg.event?.title || 'Event'}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="indigo">{reg.ticketCategoryName}</Badge>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">
                        {reg.registrationCode}
                      </td>
                      <td className="py-3 pl-4 text-right text-xs text-slate-500">
                        {new Date(reg.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
};
