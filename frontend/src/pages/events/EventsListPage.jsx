import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  CalendarDays,
  MapPin,
  Users,
  Edit3,
  Trash2,
  ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';
import { eventsApi } from '../../features/events/api/eventsApi';
import { ROUTES, buildEventRoute } from '../../constants/routes';
import { Card, CardBody } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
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

export const EventsListPage = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [timeframe, setTimeframe] = useState('all');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['events', { search, status, timeframe, page }],
    queryFn: () => eventsApi.list({ search, status, timeframe, page, limit: 9 })
  });

  const deleteMutation = useMutation({
    mutationFn: eventsApi.remove,
    onSuccess: () => {
      toast.success('Event deleted successfully');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => {
      toast.error(extractApiErrorMessage(err));
    }
  });

  const events = data?.events || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Events</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, configure, and manage all events for your organization.
          </p>
        </div>

        <Link to={ROUTES.EVENT_CREATE}>
          <Button size="lg">
            <Plus className="h-4 w-4" />
            Create Event
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardBody className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
          <div className="sm:col-span-2 relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search by event name, category, or venue..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>

          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'draft', label: 'Draft' },
              { value: 'published', label: 'Published' },
              { value: 'cancelled', label: 'Cancelled' }
            ]}
          />

          <Select
            value={timeframe}
            onChange={(e) => {
              setTimeframe(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Dates' },
              { value: 'upcoming', label: 'Upcoming' },
              { value: 'past', label: 'Past' }
            ]}
          />
        </CardBody>
      </Card>

      {isLoading ? (
        <Spinner className="py-16" label="Loading events..." />
      ) : isError ? (
        <ErrorState
          title="Could not load events"
          message={extractApiErrorMessage(error)}
          onRetry={refetch}
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No events found"
          description={
            search || status !== 'all' || timeframe !== 'all'
              ? 'Try adjusting your search or filter criteria.'
              : 'Get started by creating your organization’s first event.'
          }
          action={
            <Link to={ROUTES.EVENT_CREATE}>
              <Button>
                <Plus className="h-4 w-4" />
                Create Event
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => {
              const statusCfg = STATUS_BADGE[ev.status] || STATUS_BADGE.draft;
              return (
                <Card key={ev.id} className="flex flex-col overflow-hidden">
                  <div className="relative h-36 bg-slate-100">
                    {ev.bannerUrl ? (
                      <img
                        src={resolveMediaUrl(ev.bannerUrl)}
                        alt={ev.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-indigo-50 text-indigo-300">
                        <CalendarDays className="h-10 w-10" />
                      </div>
                    )}
                    <div className="absolute left-3 top-3">
                      <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
                    </div>
                  </div>

                  <CardBody className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-indigo-600">
                          {ev.category}
                        </span>
                        <span className="text-xs text-slate-500 capitalize">
                          {ev.mode}
                        </span>
                      </div>

                      <Link
                        to={buildEventRoute(ROUTES.EVENT_DETAIL, ev.id)}
                        className="mt-1.5 block text-base font-semibold text-slate-900 hover:text-indigo-600 line-clamp-1"
                      >
                        {ev.title}
                      </Link>

                      <p className="mt-1.5 text-xs text-slate-500 line-clamp-2">
                        {ev.description}
                      </p>

                      <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                        <p className="flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            {new Date(ev.eventDate).toLocaleDateString()} &middot; {ev.startTime}–
                            {ev.endTime}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5 truncate">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{ev.venue}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            {ev.registeredCount} registered
                            {ev.maxCapacity ? ` / ${ev.maxCapacity} max` : ''}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                      <Link
                        to={buildEventRoute(ROUTES.EVENT_DETAIL, ev.id)}
                        className="flex-1"
                      >
                        <Button variant="secondary" size="sm" className="w-full">
                          <ExternalLink className="h-3.5 w-3.5" />
                          Manage
                        </Button>
                      </Link>
                      <Link to={buildEventRoute(ROUTES.EVENT_EDIT, ev.id)}>
                        <Button variant="ghost" size="sm" aria-label="Edit event">
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Delete event"
                        onClick={() => setDeleteTarget(ev)}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardBody>
                </Card>
              );
            })}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              <p className="text-xs text-slate-500">
                Showing page {pagination.page} of {pagination.totalPages} ({pagination.total}{' '}
                events)
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete this event?"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Event"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
