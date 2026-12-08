import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Eye, Search, Users, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { eventsApi } from '../api/eventsApi';
import { Card, CardBody } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Spinner } from '../../../components/ui/Spinner';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { extractApiErrorMessage } from '../../../utils/error';
import { resolveMediaUrl } from '../../../utils/media';

export const EventParticipantsTab = ({ eventId, eventSlug, tickets = [] }) => {
  const [search, setSearch] = useState('');
  const [ticketCategoryId, setTicketCategoryId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [selectedParticipant, setSelectedParticipant] = useState(null);

  const queryParams = { search, ticketCategoryId, startDate, endDate, page, limit: 15 };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['eventParticipants', eventId, queryParams],
    queryFn: () => eventsApi.listParticipants(eventId, queryParams)
  });

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await eventsApi.exportParticipantsCsv(
        eventId,
        { search, ticketCategoryId, startDate, endDate },
        `${eventSlug || 'event'}-participants.csv`
      );
      toast.success('Participants exported to CSV');
    } catch (err) {
      toast.error(extractApiErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const participants = data?.participants || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="space-y-3 p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-4 relative">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search name, email, phone, or ID..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>

            <div className="md:col-span-3">
              <Select
                value={ticketCategoryId}
                onChange={(e) => {
                  setTicketCategoryId(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: '', label: 'All Ticket Categories' },
                  ...tickets.map((t) => ({ value: t.id, label: t.name }))
                ]}
              />
            </div>

            <div className="md:col-span-2">
              <Input
                type="date"
                aria-label="From registration date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="md:col-span-2">
              <Input
                type="date"
                aria-label="To registration date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="md:col-span-1 flex justify-end">
              <Button
                variant="secondary"
                className="w-full md:w-auto"
                onClick={handleExportCsv}
                isLoading={exporting}
                title="Export filtered participants to CSV"
              >
                <Download className="h-4 w-4" />
                <span className="md:hidden">Export CSV</span>
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      {isLoading ? (
        <Spinner className="py-12" label="Loading participants..." />
      ) : isError ? (
        <ErrorState
          title="Could not load participants"
          message={extractApiErrorMessage(error)}
          onRetry={refetch}
        />
      ) : participants.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No participants match your criteria"
          description="Registered attendees for this event will appear here."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Registration ID</th>
                  <th className="py-3 px-4">Participant</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Registered</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {participants.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-indigo-600">
                      {p.registrationCode}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{p.participantName}</p>
                      <p className="text-xs text-slate-500">{p.participantEmail}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {p.participantPhone || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="indigo">{p.ticketCategoryName}</Badge>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {new Date(p.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedParticipant(p)}
                      >
                        <Eye className="h-4 w-4" />
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
              <p className="text-xs text-slate-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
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
        </Card>
      )}

      {/* Participant Full Details Modal */}
      {selectedParticipant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Participant Details
                </h3>
                <p className="text-xs font-mono text-indigo-600">
                  {selectedParticipant.registrationCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Ticket Pass</p>
                  <p className="font-semibold text-slate-900">
                    {selectedParticipant.ticketCategoryName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Registered At</p>
                  <p className="font-medium text-slate-900">
                    {new Date(selectedParticipant.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Submitted Form Responses
                </h4>
                <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {Object.entries(selectedParticipant.responses || {}).map(([key, val]) => {
                    const isUpload = typeof val === 'string' && (val.startsWith('/uploads/') || val.startsWith('http'));
                    return (
                      <div key={key} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:justify-between sm:gap-4 text-sm">
                        <dt className="font-medium text-slate-600">{key}</dt>
                        <dd className="text-slate-900 break-all sm:text-right">
                          {isUpload ? (
                            <a
                              href={resolveMediaUrl(val)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-indigo-600 hover:underline font-medium"
                            >
                              View Uploaded File
                            </a>
                          ) : Array.isArray(val) ? (
                            val.join(', ')
                          ) : typeof val === 'boolean' ? (
                            val ? 'Yes' : 'No'
                          ) : (
                            String(val || '—')
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            </div>

            <div className="border-t border-slate-200 px-6 py-3 flex justify-end">
              <Button variant="secondary" onClick={() => setSelectedParticipant(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
