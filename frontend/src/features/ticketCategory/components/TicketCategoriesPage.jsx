import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Plus,
  Ticket,
  Edit3,
  Trash2,
  Power
} from 'lucide-react';
import toast from 'react-hot-toast';
import { eventsApi } from '../../events/api/eventsApi';
import { ticketsApi } from '../api/ticketsApi';
import { ROUTES, buildEventRoute } from '../../../constants/routes';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Textarea } from '../../../components/ui/Textarea';
import { Spinner } from '../../../components/ui/Spinner';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { extractApiErrorMessage } from '../../../utils/error';

const toDateInput = (value) => {
  if (!value) return '';
  return new Date(value).toISOString().split('T')[0];
};

export const TicketCategoriesPage = () => {
  const { eventId } = useParams();
  const queryClient = useQueryClient();

  const [editingTicket, setEditingTicket] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [maxCapacityInput, setMaxCapacityInput] = useState(null);

  const [formState, setFormState] = useState({
    name: '',
    description: '',
    capacity: '100',
    registrationStartDate: new Date().toISOString().split('T')[0],
    registrationEndDate: '',
    isActive: true
  });

  const eventQuery = useQuery({
    queryKey: ['events', eventId],
    queryFn: () => eventsApi.getById(eventId)
  });

  const ticketsQuery = useQuery({
    queryKey: ['tickets', eventId],
    queryFn: () => ticketsApi.list(eventId)
  });

  const maxCapMutation = useMutation({
    mutationFn: (maxCapacity) => eventsApi.update(eventId, { maxCapacity }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['events', eventId], updated);
      setMaxCapacityInput(null);
      toast.success('Event registration limit updated');
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  const saveTicketMutation = useMutation({
    mutationFn: ({ id, payload }) =>
      id ? ticketsApi.update(eventId, id, payload) : ticketsApi.create(eventId, payload),
    onSuccess: () => {
      toast.success(editingTicket ? 'Ticket category updated' : 'Ticket category created');
      queryClient.invalidateQueries({ queryKey: ['tickets', eventId] });
      setShowForm(false);
      setEditingTicket(null);
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }) => ticketsApi.update(eventId, id, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets', eventId] });
      toast.success('Ticket status updated');
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => ticketsApi.remove(eventId, id),
    onSuccess: () => {
      toast.success('Ticket category deleted');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['tickets', eventId] });
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  if (eventQuery.isLoading || ticketsQuery.isLoading) {
    return <Spinner className="py-20" label="Loading ticket categories..." />;
  }

  if (eventQuery.isError || ticketsQuery.isError) {
    return (
      <ErrorState
        title="Could not load tickets"
        message={extractApiErrorMessage(eventQuery.error || ticketsQuery.error)}
        onRetry={() => {
          eventQuery.refetch();
          ticketsQuery.refetch();
        }}
      />
    );
  }

  const event = eventQuery.data;
  const tickets = ticketsQuery.data || [];

  const openCreateForm = () => {
    setEditingTicket(null);
    setFormState({
      name: '',
      description: '',
      capacity: '100',
      registrationStartDate: new Date().toISOString().split('T')[0],
      registrationEndDate: toDateInput(event.eventDate),
      isActive: true
    });
    setShowForm(true);
  };

  const openEditForm = (ticket) => {
    setEditingTicket(ticket);
    setFormState({
      name: ticket.name,
      description: ticket.description || '',
      capacity: String(ticket.capacity),
      registrationStartDate: toDateInput(ticket.registrationStartDate),
      registrationEndDate: toDateInput(ticket.registrationEndDate),
      isActive: ticket.isActive
    });
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveTicketMutation.mutate({
      id: editingTicket?.id || null,
      payload: {
        name: formState.name,
        description: formState.description,
        capacity: Number(formState.capacity),
        registrationStartDate: formState.registrationStartDate,
        registrationEndDate: formState.registrationEndDate,
        isActive: formState.isActive
      }
    });
  };

  const effectiveMaxCap =
    maxCapacityInput !== null
      ? maxCapacityInput
      : event.maxCapacity != null
      ? String(event.maxCapacity)
      : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to={buildEventRoute(ROUTES.EVENT_DETAIL, eventId)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {event.title}
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Tickets &amp; Registration Capacity
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            All passes are free. Configure pass types, capacities, and registration windows.
          </p>
        </div>

        <Button onClick={openCreateForm}>
          <Plus className="h-4 w-4" />
          Add Ticket Category
        </Button>
      </div>

      {/* Event-level max capacity */}
      <Card>
        <CardBody className="flex flex-col gap-3 p-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1 max-w-md">
            <Input
              label="Event-Level Maximum Registration Limit"
              type="number"
              min="1"
              placeholder="Unlimited"
              hint={`Current total registrations: ${event.registeredCount}. Leave empty for no event-wide cap.`}
              value={effectiveMaxCap}
              onChange={(e) => setMaxCapacityInput(e.target.value)}
            />
          </div>
          <Button
            variant="secondary"
            isLoading={maxCapMutation.isPending}
            disabled={maxCapacityInput === null}
            onClick={() =>
              maxCapMutation.mutate(effectiveMaxCap === '' ? null : Number(effectiveMaxCap))
            }
          >
            Update Event Limit
          </Button>
        </CardBody>
      </Card>

      {/* Create / Edit Ticket Form */}
      {showForm && (
        <Card>
          <CardHeader
            title={editingTicket ? `Edit: ${editingTicket.name}` : 'New Ticket Category'}
            description="Define pass capacity and the dates participants can register for this category."
          />
          <CardBody>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Category Name"
                  placeholder="General Pass / Student Pass / VIP Pass"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                />
                <Input
                  label="Seat Capacity"
                  type="number"
                  min="1"
                  required
                  value={formState.capacity}
                  onChange={(e) => setFormState((s) => ({ ...s, capacity: e.target.value }))}
                />
              </div>

              <Textarea
                label="Description (optional)"
                placeholder="Includes access to all main stage talks and workshops."
                rows={2}
                value={formState.description}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, description: e.target.value }))
                }
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Registration Start Date"
                  type="date"
                  required
                  value={formState.registrationStartDate}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, registrationStartDate: e.target.value }))
                  }
                />
                <Input
                  label="Registration End Date"
                  type="date"
                  required
                  value={formState.registrationEndDate}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, registrationEndDate: e.target.value }))
                  }
                />
              </div>

              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.isActive}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, isActive: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Active (available for registration)</span>
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setShowForm(false);
                    setEditingTicket(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" isLoading={saveTicketMutation.isPending}>
                  {editingTicket ? 'Save Ticket Category' : 'Create Ticket Category'}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {/* Tickets List */}
      {tickets.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No ticket categories yet"
          description="Create at least one ticket category (e.g., General Pass) before publishing your event."
          action={
            <Button onClick={openCreateForm}>
              <Plus className="h-4 w-4" />
              Add Ticket Category
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tickets.map((ticket) => {
            const pct = Math.min(
              100,
              Math.round((ticket.registeredCount / ticket.capacity) * 100)
            );
            return (
              <Card key={ticket.id}>
                <CardBody className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-semibold text-slate-900">
                          {ticket.name}
                        </h3>
                        <Badge variant={ticket.isActive ? 'success' : 'neutral'}>
                          {ticket.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      {ticket.description && (
                        <p className="mt-1 text-xs text-slate-600">{ticket.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          toggleMutation.mutate({
                            id: ticket.id,
                            isActive: !ticket.isActive
                          })
                        }
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                        title={ticket.isActive ? 'Deactivate' : 'Activate'}
                        aria-label="Toggle ticket status"
                      >
                        <Power className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(ticket)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                        aria-label="Edit ticket"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(ticket)}
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        aria-label="Delete ticket"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-600 mb-1.5">
                      <span>
                        {ticket.registeredCount} / {ticket.capacity} booked
                      </span>
                      <span>{ticket.remainingSeats} remaining</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-xs text-slate-500">
                    Registration window:{' '}
                    <span className="font-medium text-slate-700">
                      {new Date(ticket.registrationStartDate).toLocaleDateString()} –{' '}
                      {new Date(ticket.registrationEndDate).toLocaleDateString()}
                    </span>
                  </p>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete ticket category?"
        description={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
