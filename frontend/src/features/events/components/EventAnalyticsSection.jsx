import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { Users, Armchair, Ticket } from 'lucide-react';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';

export const EventAnalyticsSection = ({ analytics }) => {
  if (!analytics) return null;

  const {
    totalRegistrations = 0,
    maxCapacity,
    seatsRemaining = 0,
    ticketBreakdown = [],
    registrationsOverTime = []
  } = analytics;

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardBody className="flex items-center gap-3.5 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Registrations</p>
              <p className="mt-0.5 text-2xl font-bold text-slate-900">
                {totalRegistrations}
              </p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-center gap-3.5 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Armchair className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Seats Remaining</p>
              <p className="mt-0.5 text-2xl font-bold text-slate-900">
                {seatsRemaining}
                {maxCapacity != null && (
                  <span className="ml-1 text-xs font-normal text-slate-500">
                    / {maxCapacity} event limit
                  </span>
                )}
              </p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-center gap-3.5 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Ticket Categories</p>
              <p className="mt-0.5 text-2xl font-bold text-slate-900">
                {ticketBreakdown.length}
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Per Ticket Category Breakdown */}
        <Card>
          <CardHeader
            title="Registrations per Ticket Category"
            description="Capacity utilization across your configured passes"
          />
          <CardBody className="space-y-4">
            {ticketBreakdown.length === 0 ? (
              <p className="text-sm text-slate-500">No ticket categories configured yet.</p>
            ) : (
              ticketBreakdown.map((t) => {
                const pct = t.capacity
                  ? Math.min(100, Math.round((t.registeredCount / t.capacity) * 100))
                  : 0;
                return (
                  <div key={t.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-900">{t.name}</span>
                        {!t.isActive && <Badge variant="neutral">Inactive</Badge>}
                      </div>
                      <span className="text-xs font-medium text-slate-600">
                        {t.registeredCount} / {t.capacity} ({t.remainingSeats} left)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardBody>
        </Card>

        {/* Registrations Over Time Chart (Bonus) */}
        <Card>
          <CardHeader
            title="Registrations Over Time"
            description="Daily confirmed registration trend"
          />
          <CardBody>
            {registrationsOverTime.length === 0 ? (
              <div className="flex h-52 items-center justify-center text-sm text-slate-500">
                Registration trend chart will appear once attendees register.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={registrationsOverTime}>
                    <defs>
                      <linearGradient id="regGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="registrations"
                      stroke="#4f46e5"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#regGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
};
