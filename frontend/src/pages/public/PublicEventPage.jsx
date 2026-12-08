import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CalendarDays, Lock, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { publicEventApi } from '../../features/publicEvent/api/publicEventApi';
import { validateClientDynamicForm } from '../../features/publicEvent/utils/validateClientForm';
import { LandingPageRenderer } from '../../features/landingPage/components/LandingPageRenderer';
import { TicketSelector } from '../../features/publicEvent/components/TicketSelector';
import { DynamicFormRenderer } from '../../features/registrationForm/components/DynamicFormRenderer';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { extractApiErrorMessage, extractFieldErrors } from '../../utils/error';
import { resolveMediaUrl } from '../../utils/media';

const generateSubmissionKey = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `sub-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const PublicEventPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const registrationSectionRef = useRef(null);

  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [formValues, setFormValues] = useState({});
  const [formFiles, setFormFiles] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [submissionKey, setSubmissionKey] = useState(() => generateSubmissionKey());

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['publicEvent', slug],
    queryFn: () => publicEventApi.getBySlug(slug),
    retry: false
  });

  useEffect(() => {
    if (data?.tickets?.length && !selectedTicketId) {
      const firstAvailable = data.tickets.find((t) => t.availability === 'available');
      if (firstAvailable) {
        setSelectedTicketId(firstAvailable.id);
      }
    }
  }, [data, selectedTicketId]);

  const registerMutation = useMutation({
    mutationFn: (payload) => publicEventApi.register(slug, payload),
    onSuccess: (result) => {
      toast.success('Registration confirmed!');
      navigate(`/event/${slug}/confirmation/${result.registration.registrationCode}`, {
        state: { confirmation: result }
      });
    },
    onError: (err) => {
      const serverFieldErrors = extractFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setFieldErrors(serverFieldErrors);
      }
      setSubmissionKey(generateSubmissionKey());
      toast.error(extractApiErrorMessage(err));
    }
  });

  if (isLoading) {
    return <Spinner fullPage label="Loading event page..." />;
  }

  if (isError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-lg">
          <ErrorState
            title="Event Unavailable"
            message={extractApiErrorMessage(
              error,
              'This event does not exist or is no longer published.'
            )}
            onRetry={refetch}
          />
        </div>
      </div>
    );
  }

  const { event, organization, landingPage, registrationForm, tickets } = data;
  const primaryColor = landingPage?.theme?.primaryColor || '#4f46e5';
  const surfaceColor = landingPage?.theme?.surfaceColor || '#ffffff';
  const textColor = landingPage?.theme?.textColor || '#0f172a';
  const buttonRadius = landingPage?.theme?.buttonRadius || 'rounded-lg';

  const hasAvailableTickets = tickets.some((t) => t.availability === 'available');
  const eventFull = event.remainingSeats !== null && event.remainingSeats <= 0;
  const canRegister = event.isRegistrationOpen && hasAvailableTickets && !eventFull;

  const scrollToRegistration = () => {
    registrationSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleFieldChange = (key, value) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleFileChange = (key, file) => {
    setFormFiles((prev) => ({ ...prev, [key]: file }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!selectedTicketId) {
      toast.error('Please select a ticket category.');
      return;
    }

    const clientErrors = validateClientDynamicForm(
      registrationForm.fields,
      formValues,
      formFiles
    );

    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      toast.error('Please fix the highlighted fields before submitting.');
      return;
    }

    const hasFiles = Object.values(formFiles).some(Boolean);
    if (hasFiles) {
      const fd = new FormData();
      fd.append('ticketCategoryId', selectedTicketId);
      fd.append('submissionKey', submissionKey);
      fd.append('responses', JSON.stringify(formValues));
      Object.entries(formFiles).forEach(([key, file]) => {
        if (file) fd.append(key, file);
      });
      registerMutation.mutate(fd);
      return;
    }

    registerMutation.mutate({
      ticketCategoryId: selectedTicketId,
      submissionKey,
      responses: formValues
    });
  };

  const registrationSlot = (
    <section
      ref={registrationSectionRef}
      id="register"
      className="rounded-2xl border border-slate-200/80 p-6 sm:p-8"
      style={{ backgroundColor: surfaceColor, color: textColor }}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/70 pb-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Event Registration</h2>
          <p className="mt-1 text-sm opacity-75">
            Select a free pass and complete your details below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {event.remainingSeats !== null && (
            <Badge variant={event.remainingSeats > 0 ? 'indigo' : 'danger'}>
              <Users className="h-3.5 w-3.5" />
              {event.remainingSeats} event seats left
            </Badge>
          )}
          <Badge variant="neutral">
            <CalendarDays className="h-3.5 w-3.5" />
            {new Date(event.eventDate).toLocaleDateString()}
          </Badge>
        </div>
      </div>

      {!event.isRegistrationOpen ? (
        <div className="mt-6 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-800">
          <Lock className="h-5 w-5 shrink-0" />
          <p className="text-sm font-medium">
            Registrations are currently closed by the organizer.
          </p>
        </div>
      ) : eventFull ? (
        <div className="mt-6 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-5 text-rose-800">
          <Lock className="h-5 w-5 shrink-0" />
          <p className="text-sm font-medium">
            This event has reached its maximum registration capacity.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-6" noValidate>
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold uppercase tracking-wider opacity-75">
              1. Choose Ticket Category
            </h3>
            <TicketSelector
              tickets={tickets}
              selectedTicketId={selectedTicketId}
              onSelect={setSelectedTicketId}
              primaryColor={primaryColor}
            />
          </div>

          {canRegister && (
            <>
              <div className="space-y-3 border-t border-slate-200/70 pt-6">
                <h3 className="text-sm font-semibold uppercase tracking-wider opacity-75">
                  2. Participant Details
                </h3>
                <DynamicFormRenderer
                  fields={registrationForm.fields}
                  values={formValues}
                  errors={fieldErrors}
                  onChange={handleFieldChange}
                  onFileChange={handleFileChange}
                />
              </div>

              <Button
                type="submit"
                size="lg"
                className={`w-full sm:w-auto ${buttonRadius}`}
                style={{ backgroundColor: primaryColor }}
                isLoading={registerMutation.isPending}
              >
                Complete Free Registration
              </Button>
            </>
          )}
        </form>
      )}
    </section>
  );

  return (
    <div className="min-h-screen">
      {/* Organization Top Bar */}
      <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {organization.logoUrl && (
              <img
                src={resolveMediaUrl(organization.logoUrl)}
                alt={organization.name}
                className="h-8 w-8 rounded-lg border border-slate-200 object-cover"
              />
            )}
            <span className="text-sm font-semibold text-slate-900">
              {organization.name}
            </span>
          </div>
          <span className="text-xs text-slate-500">Powered by EventFlow</span>
        </div>
      </div>

      <LandingPageRenderer
        config={landingPage}
        event={event}
        onCtaClick={scrollToRegistration}
        registrationSlot={registrationSlot}
      />
    </div>
  );
};
