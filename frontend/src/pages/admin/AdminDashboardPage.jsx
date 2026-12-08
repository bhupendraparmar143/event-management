import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  CalendarDays,
  Users,
  ShieldAlert,
  LogOut,
  Search,
  Ban,
  CheckCircle2,
  RotateCcw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi, adminTokenStorage } from '../../features/admin/api/adminApi';
import { ROUTES } from '../../constants/routes';
import { Card, CardBody } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Spinner } from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { extractApiErrorMessage } from '../../utils/error';

export const AdminDashboardPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const hasToken = Boolean(adminTokenStorage.get());

  const [tab, setTab] = useState('organizations'); // 'organizations' | 'events'
  const [search, setSearch] = useState('');
  const [orgConfirm, setOrgConfirm] = useState(null);
  const [takedownTarget, setTakedownTarget] = useState(null);
  const [takedownReason, setTakedownReason] = useState('');

  const meQuery = useQuery({
    queryKey: ['admin', 'me'],
    queryFn: adminApi.getMe,
    enabled: hasToken,
    retry: false
  });

  const overviewQuery = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: adminApi.getOverview,
    enabled: Boolean(meQuery.data)
  });

  const orgsQuery = useQuery({
    queryKey: ['admin', 'organizations', search],
    queryFn: () => adminApi.listOrganizations(search),
    enabled: Boolean(meQuery.data) && tab === 'organizations'
  });

  const eventsQuery = useQuery({
    queryKey: ['admin', 'events', search],
    queryFn: () => adminApi.listEvents(search),
    enabled: Boolean(meQuery.data) && tab === 'events'
  });

  const toggleOrgMutation = useMutation({
    mutationFn: ({ id, isActive }) => adminApi.setOrganizationStatus(id, isActive),
    onSuccess: () => {
      toast.success('Organization status updated');
      setOrgConfirm(null);
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  const takedownMutation = useMutation({
    mutationFn: ({ id, reason }) => adminApi.takedownEvent(id, reason),
    onSuccess: () => {
      toast.success('Event taken down');
      setTakedownTarget(null);
      setTakedownReason('');
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  const restoreMutation = useMutation({
    mutationFn: adminApi.restoreEvent,
    onSuccess: () => {
      toast.success('Event restored to draft');
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  if (!hasToken) {
    return <Navigate to={ROUTES.ADMIN_LOGIN} replace />;
  }

  if (meQuery.isLoading) {
    return <Spinner fullPage label="Verifying admin session..." />;
  }

  if (meQuery.isError) {
    adminTokenStorage.clear();
    return <Navigate to={ROUTES.ADMIN_LOGIN} replace />;
  }

  const handleLogout = () => {
    adminTokenStorage.clear();
    queryClient.removeQueries({ queryKey: ['admin'] });
    navigate(ROUTES.ADMIN_LOGIN, { replace: true });
  };

  const overview = overviewQuery.data;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">
                EventFlow Platform Admin
              </h1>
              <p className="text-xs text-slate-500">{meQuery.data.email}</p>
            </div>
          </div>

          <Button variant="secondary" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8">
        {overview && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <CardBody className="flex items-center gap-3.5 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Organizations</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {overview.totalOrganizations}
                    <span className="ml-1.5 text-xs font-normal text-emerald-600">
                      ({overview.activeOrganizations} active)
                    </span>
                  </p>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardBody className="flex items-center gap-3.5 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <CalendarDays className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Platform Events</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {overview.totalEvents}
                    <span className="ml-1.5 text-xs font-normal text-slate-500">
                      ({overview.publishedEvents} published)
                    </span>
                  </p>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardBody className="flex items-center gap-3.5 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Total Platform Registrations
                  </p>
                  <p className="text-2xl font-bold text-slate-900">
                    {overview.totalRegistrations}
                  </p>
                </div>
              </CardBody>
            </Card>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2">
            <Button
              variant={tab === 'organizations' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => {
                setTab('organizations');
                setSearch('');
              }}
            >
              Organizations
            </Button>
            <Button
              variant={tab === 'events' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => {
                setTab('events');
                setSearch('');
              }}
            >
              Events Moderation
            </Button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              placeholder={`Search ${tab}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {tab === 'organizations' ? (
          orgsQuery.isLoading ? (
            <Spinner className="py-12" label="Loading organizations..." />
          ) : orgsQuery.isError ? (
            <ErrorState
              message={extractApiErrorMessage(orgsQuery.error)}
              onRetry={orgsQuery.refetch}
            />
          ) : (
            <Card>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50">
                    <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Organization</th>
                      <th className="py-3 px-4">Events</th>
                      <th className="py-3 px-4">Registrations</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {(orgsQuery.data || []).map((org) => (
                      <tr key={org.id}>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{org.name}</p>
                          <p className="text-xs text-slate-500">{org.email}</p>
                        </td>
                        <td className="py-3 px-4">{org.eventsCount}</td>
                        <td className="py-3 px-4">{org.registrationsCount}</td>
                        <td className="py-3 px-4">
                          <Badge variant={org.isActive ? 'success' : 'danger'}>
                            {org.isActive ? 'Active' : 'Deactivated'}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant={org.isActive ? 'danger' : 'secondary'}
                            size="sm"
                            onClick={() => setOrgConfirm(org)}
                          >
                            {org.isActive ? (
                              <>
                                <Ban className="h-3.5 w-3.5" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Activate
                              </>
                            )}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )
        ) : eventsQuery.isLoading ? (
          <Spinner className="py-12" label="Loading platform events..." />
        ) : eventsQuery.isError ? (
          <ErrorState
            message={extractApiErrorMessage(eventsQuery.error)}
            onRetry={eventsQuery.refetch}
          />
        ) : (
          <Card>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50">
                  <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Event</th>
                    <th className="py-3 px-4">Organization</th>
                    <th className="py-3 px-4">Registrations</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {(eventsQuery.data || []).map((ev) => (
                    <tr key={ev.id}>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{ev.title}</p>
                        <p className="text-xs font-mono text-slate-500">/event/{ev.slug}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-slate-900">{ev.organization?.name || '—'}</p>
                        <p className="text-xs text-slate-500">
                          {ev.organization?.email || ''}
                        </p>
                      </td>
                      <td className="py-3 px-4">{ev.registeredCount}</td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            ev.status === 'published'
                              ? 'success'
                              : ev.status === 'taken_down' || ev.status === 'cancelled'
                              ? 'danger'
                              : 'neutral'
                          }
                        >
                          {ev.status.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {ev.status === 'taken_down' ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            isLoading={restoreMutation.isPending}
                            onClick={() => restoreMutation.mutate(ev.id)}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Restore
                          </Button>
                        ) : (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => {
                              setTakedownTarget(ev);
                              setTakedownReason('');
                            }}
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Take Down
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </main>

      <ConfirmDialog
        isOpen={Boolean(orgConfirm)}
        title={
          orgConfirm?.isActive
            ? 'Deactivate this organization?'
            : 'Activate this organization?'
        }
        description={
          orgConfirm?.isActive
            ? `"${orgConfirm?.name}" will be immediately blocked from accessing dashboard APIs and its public events will be hidden.`
            : `"${orgConfirm?.name}" will regain access to its workspace.`
        }
        confirmLabel={orgConfirm?.isActive ? 'Deactivate' : 'Activate'}
        variant={orgConfirm?.isActive ? 'danger' : 'primary'}
        isLoading={toggleOrgMutation.isPending}
        onConfirm={() =>
          toggleOrgMutation.mutate({
            id: orgConfirm.id,
            isActive: !orgConfirm.isActive
          })
        }
        onCancel={() => setOrgConfirm(null)}
      />

      {takedownTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              Take down "{takedownTarget.title}"?
            </h3>
            <p className="text-sm text-slate-600">
              This will immediately unpublish the event, close registrations, and hide its public page.
            </p>
            <Textarea
              label="Moderation Reason"
              required
              placeholder="Explain why this event is being taken down (min 5 characters)..."
              value={takedownReason}
              onChange={(e) => setTakedownReason(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setTakedownTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                isLoading={takedownMutation.isPending}
                disabled={takedownReason.trim().length < 5}
                onClick={() =>
                  takedownMutation.mutate({
                    id: takedownTarget.id,
                    reason: takedownReason.trim()
                  })
                }
              >
                Confirm Takedown
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
