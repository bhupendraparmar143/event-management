import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  CalendarDays,
  Clock,
  MapPin,
  Download,
  Printer,
  Ticket
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';

export const TicketPassCard = ({ registration, event }) => {
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (!registration?.registrationCode) return;

    const qrPayload = JSON.stringify({
      registrationId: registration.registrationCode,
      event: event?.title || '',
      slug: event?.slug || '',
      participant: registration.participantName,
      ticket: registration.ticketCategoryName
    });

    QRCode.toDataURL(qrPayload, {
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [registration, event]);

  const handleDownloadTicketImage = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 460;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background card
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top indigo header bar
    ctx.fillStyle = '#4f46e5';
    ctx.fillRect(0, 0, canvas.width, 92);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Inter, Arial, sans-serif';
    ctx.fillText(event?.title || 'Event Pass', 36, 56);

    ctx.font = '14px Inter, Arial, sans-serif';
    ctx.fillStyle = '#e0e7ff';
    ctx.fillText('OFFICIAL FREE REGISTRATION PASS', 36, 78);

    // Ticket details
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 13px Inter, Arial, sans-serif';
    ctx.fillText('PARTICIPANT', 36, 145);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px Inter, Arial, sans-serif';
    ctx.fillText(registration.participantName || '', 36, 175);

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 13px Inter, Arial, sans-serif';
    ctx.fillText('TICKET CATEGORY', 36, 225);
    ctx.fillStyle = '#4f46e5';
    ctx.font = 'bold 20px Inter, Arial, sans-serif';
    ctx.fillText(registration.ticketCategoryName || '', 36, 253);

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 13px Inter, Arial, sans-serif';
    ctx.fillText('DATE & VENUE', 36, 305);
    ctx.fillStyle = '#0f172a';
    ctx.font = '16px Inter, Arial, sans-serif';
    const dateLabel = event?.eventDate
      ? `${new Date(event.eventDate).toLocaleDateString()} · ${event.startTime || ''} – ${event.endTime || ''}`
      : '';
    ctx.fillText(dateLabel, 36, 330);
    ctx.fillText(event?.venue || '', 36, 356);

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 13px Inter, Arial, sans-serif';
    ctx.fillText('REGISTRATION ID', 36, 404);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(registration.registrationCode, 36, 430);

    // Divider
    ctx.strokeStyle = '#cbd5e1';
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(610, 110);
    ctx.lineTo(610, 430);
    ctx.stroke();

    if (qrDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 650, 145, 210, 210);
        ctx.fillStyle = '#64748b';
        ctx.font = '13px Inter, Arial, sans-serif';
        ctx.fillText('Scan for check-in', 696, 382);

        const link = document.createElement('a');
        link.download = `ticket-${registration.registrationCode}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      };
      img.src = qrDataUrl;
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          Registration Confirmed!
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Your seat is reserved. Save or download your ticket pass below.
        </p>
        <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-4 py-2">
          <span className="text-xs font-medium text-slate-500">Registration ID:</span>
          <span className="font-mono text-sm font-bold text-indigo-600">
            {registration.registrationCode}
          </span>
        </div>
      </div>

      {/* Printable / Downloadable Pass */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm print:shadow-none">
        <div className="bg-indigo-600 px-6 py-5 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
              Event Entry Pass
            </p>
            <h2 className="mt-0.5 text-xl font-bold">{event?.title}</h2>
          </div>
          <Badge className="bg-white/15 text-white border-white/25">
            <Ticket className="h-3.5 w-3.5" />
            {registration.ticketCategoryName}
          </Badge>
        </div>

        <div className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-12 md:divide-x md:divide-y-0">
          <div className="p-6 md:col-span-8 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Attendee
                </p>
                <p className="mt-1 text-base font-semibold text-slate-900">
                  {registration.participantName}
                </p>
                <p className="text-xs text-slate-500">{registration.participantEmail}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Registration ID
                </p>
                <p className="mt-1 font-mono text-base font-bold text-indigo-600">
                  {registration.registrationCode}
                </p>
                <p className="text-xs text-slate-500">
                  Booked {new Date(registration.createdAt).toLocaleString()}
                </p>
              </div>
            </div>

            {event && (
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-3">
                <div className="flex items-center gap-2 text-slate-700">
                  <CalendarDays className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span>{new Date(event.eventDate).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Clock className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span>
                    {event.startTime} – {event.endTime}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 truncate">
                  <MapPin className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span className="truncate">{event.venue}</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col items-center justify-center p-6 md:col-span-4 bg-slate-50/60">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code for ${registration.registrationCode}`}
                className="h-40 w-40 rounded-xl border border-slate-200 bg-white p-2"
              />
            ) : (
              <div className="h-40 w-40 rounded-xl border border-slate-200 bg-white" />
            )}
            <p className="mt-2.5 text-xs font-medium text-slate-500">
              Present QR code at check-in
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 print:hidden">
        <Button onClick={handleDownloadTicketImage}>
          <Download className="h-4 w-4" />
          Download Ticket Pass (PNG)
        </Button>
        <Button variant="secondary" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Print Ticket
        </Button>
      </div>
    </div>
  );
};
