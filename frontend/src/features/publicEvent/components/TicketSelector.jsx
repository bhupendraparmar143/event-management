import { CheckCircle2, Ticket } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';

const AVAILABILITY_META = {
  available: { label: 'Free Pass', variant: 'success', disabled: false },
  sold_out: { label: 'Sold Out', variant: 'danger', disabled: true },
  not_started: { label: 'Opening Soon', variant: 'warning', disabled: true },
  ended: { label: 'Closed', variant: 'neutral', disabled: true }
};

export const TicketSelector = ({
  tickets = [],
  selectedTicketId,
  onSelect,
  primaryColor = '#4f46e5'
}) => {
  if (tickets.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
        No ticket categories are currently available for this event.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {tickets.map((ticket) => {
        const meta = AVAILABILITY_META[ticket.availability] || AVAILABILITY_META.available;
        const isSelected = selectedTicketId === ticket.id && !meta.disabled;

        return (
          <button
            key={ticket.id}
            type="button"
            disabled={meta.disabled}
            onClick={() => !meta.disabled && onSelect(ticket.id)}
            className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
              meta.disabled
                ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-65'
                : isSelected
                ? 'cursor-pointer bg-indigo-50/40 shadow-xs'
                : 'cursor-pointer border-slate-200 bg-white hover:border-slate-300'
            }`}
            style={
              isSelected
                ? { borderColor: primaryColor, boxShadow: `0 0 0 1px ${primaryColor}` }
                : undefined
            }
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Ticket className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
                  <span className="text-sm font-semibold text-slate-900">
                    {ticket.name}
                  </span>
                </div>
                <Badge variant={meta.variant}>{meta.label}</Badge>
              </div>

              {ticket.description && (
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  {ticket.description}
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
              <span className="font-medium text-slate-600">
                {meta.disabled
                  ? ticket.availability === 'not_started'
                    ? `Opens ${new Date(ticket.registrationStartDate).toLocaleDateString()}`
                    : ticket.availability === 'ended'
                    ? `Ended ${new Date(ticket.registrationEndDate).toLocaleDateString()}`
                    : '0 seats left'
                  : `${ticket.remainingSeats} seats remaining`}
              </span>

              {isSelected && (
                <span
                  className="inline-flex items-center gap-1 font-semibold"
                  style={{ color: primaryColor }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Selected
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
};
