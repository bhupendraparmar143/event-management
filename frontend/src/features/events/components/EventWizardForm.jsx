import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  X,
  Calendar,
  MapPin,
  Users,
  Sparkles
} from 'lucide-react';
import { EVENT_CATEGORIES, STEP_FIELDS, eventFormSchema } from '../schemas/eventSchemas';
import { Input } from '../../../components/ui/Input';
import { Textarea } from '../../../components/ui/Textarea';
import { Select } from '../../../components/ui/Select';
import { Button } from '../../../components/ui/Button';
import { Card, CardBody } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { resolveMediaUrl } from '../../../utils/media';
import { cn } from '../../../utils/cn';

const STEPS = [
  { id: 0, title: 'Basic Info', icon: Sparkles },
  { id: 1, title: 'Date & Venue', icon: Calendar },
  { id: 2, title: 'Organizer & Capacity', icon: Users },
  { id: 3, title: 'Media & Review', icon: MapPin }
];

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export const EventWizardForm = ({
  initialValues = null,
  onSubmitPayload,
  isSubmitting = false,
  submitLabel = 'Create Event',
  defaultOrganizerName = '',
  defaultContactEmail = '',
  defaultContactPhone = ''
}) => {
  const [step, setStep] = useState(0);
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [mediaError, setMediaError] = useState('');

  const formattedInitialDate = initialValues?.eventDate
    ? new Date(initialValues.eventDate).toISOString().split('T')[0]
    : '';

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    setValue,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: initialValues?.title || '',
      category: initialValues?.category || 'Technology',
      description: initialValues?.description || '',
      eventDate: formattedInitialDate,
      startTime: initialValues?.startTime || '09:00',
      endTime: initialValues?.endTime || '17:00',
      mode: initialValues?.mode || 'offline',
      venue: initialValues?.venue || '',
      organizerName: initialValues?.organizerDetails?.name || defaultOrganizerName,
      organizerBio: initialValues?.organizerDetails?.bio || '',
      contactEmail: initialValues?.contactInfo?.email || defaultContactEmail,
      contactPhone: initialValues?.contactInfo?.phone || defaultContactPhone,
      maxCapacity:
        initialValues?.maxCapacity !== null && initialValues?.maxCapacity !== undefined
          ? String(initialValues.maxCapacity)
          : '',
      bannerUrl: initialValues?.bannerUrl || '',
      logoUrl: initialValues?.logoUrl || ''
    }
  });

  const values = watch();

  const handleNext = async () => {
    const valid = await trigger(STEP_FIELDS[step]);
    if (valid) {
      setStep((prev) => Math.min(prev + 1, STEPS.length - 1));
    }
  };

  const handlePrev = () => {
    setStep((prev) => Math.max(prev - 1, 0));
  };

  const handleFilePick = (type, event) => {
    const file = event.target.files?.[0];
    setMediaError('');
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMediaError('Please choose a valid image file (PNG, JPG, WebP, GIF, SVG).');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setMediaError('Image file must be 5MB or smaller.');
      return;
    }

    const preview = URL.createObjectURL(file);
    if (type === 'banner') {
      if (bannerPreview) URL.revokeObjectURL(bannerPreview);
      setBannerFile(file);
      setBannerPreview(preview);
    } else {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
      setLogoFile(file);
      setLogoPreview(preview);
    }
  };

  const clearFile = (type) => {
    if (type === 'banner') {
      if (bannerPreview) URL.revokeObjectURL(bannerPreview);
      setBannerFile(null);
      setBannerPreview('');
      setValue('bannerUrl', '');
    } else {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
      setLogoFile(null);
      setLogoPreview('');
      setValue('logoUrl', '');
    }
  };

  const onFormSubmit = (formValues) => {
    if (bannerFile || logoFile) {
      const formData = new FormData();
      Object.entries(formValues).forEach(([key, val]) => {
        if (key === 'maxCapacity') {
          if (val !== '') formData.append(key, val);
          return;
        }
        formData.append(key, val ?? '');
      });
      if (bannerFile) formData.append('banner', bannerFile);
      if (logoFile) formData.append('logo', logoFile);
      onSubmitPayload(formData);
      return;
    }

    onSubmitPayload({
      ...formValues,
      maxCapacity: formValues.maxCapacity === '' ? null : Number(formValues.maxCapacity)
    });
  };

  const activeBanner = bannerPreview || resolveMediaUrl(values.bannerUrl);
  const activeLogo = logoPreview || resolveMediaUrl(values.logoUrl);

  return (
    <div className="space-y-6">
      {/* Stepper */}
      <nav aria-label="Event creation steps" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STEPS.map((item, idx) => {
          const isCurrent = step === idx;
          const isCompleted = idx < step;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (idx <= step) setStep(idx);
              }}
              className={cn(
                'flex items-center gap-2.5 rounded-xl border p-3 text-left transition-colors',
                isCurrent
                  ? 'border-indigo-600 bg-indigo-50/60 text-indigo-700'
                  : isCompleted
                  ? 'border-emerald-200 bg-emerald-50/50 text-emerald-700 cursor-pointer'
                  : 'border-slate-200 bg-white text-slate-500 cursor-default'
              )}
            >
              <div
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold',
                  isCurrent
                    ? 'bg-indigo-600 text-white'
                    : isCompleted
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600'
                )}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : <Icon className="h-3.5 w-3.5" />}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wider opacity-75">
                  Step {idx + 1}
                </p>
                <p className="truncate text-xs font-semibold">{item.title}</p>
              </div>
            </button>
          );
        })}
      </nav>

      <Card>
        <CardBody className="p-6">
          <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6" noValidate>
            {step === 0 && (
              <div className="space-y-4">
                <Input
                  label="Event Name"
                  placeholder="TechFest 2027 Annual Summit"
                  required
                  error={errors.title?.message}
                  {...register('title')}
                />

                <Select
                  label="Category"
                  required
                  error={errors.category?.message}
                  options={EVENT_CATEGORIES.map((c) => ({ value: c, label: c }))}
                  {...register('category')}
                />

                <Textarea
                  label="Event Description"
                  placeholder="Describe what attendees will experience, key topics, and why they should join..."
                  rows={5}
                  required
                  error={errors.description?.message}
                  {...register('description')}
                />
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Input
                    label="Event Date"
                    type="date"
                    required
                    error={errors.eventDate?.message}
                    {...register('eventDate')}
                  />
                  <Input
                    label="Start Time"
                    type="time"
                    required
                    error={errors.startTime?.message}
                    {...register('startTime')}
                  />
                  <Input
                    label="End Time"
                    type="time"
                    required
                    error={errors.endTime?.message}
                    {...register('endTime')}
                  />
                </div>

                <Select
                  label="Event Format"
                  required
                  error={errors.mode?.message}
                  options={[
                    { value: 'offline', label: 'Offline (In-Person Venue)' },
                    { value: 'online', label: 'Online (Virtual / Live Stream)' }
                  ]}
                  {...register('mode')}
                />

                <Input
                  label={
                    values.mode === 'online'
                      ? 'Meeting Platform / Joining Instructions'
                      : 'Venue Address / Location'
                  }
                  placeholder={
                    values.mode === 'online'
                      ? 'Zoom / Google Meet link will be emailed before start'
                      : 'Convention Center Hall B, Bengaluru'
                  }
                  required
                  error={errors.venue?.message}
                  {...register('venue')}
                />
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Organizer Name"
                    placeholder="Acme Developer Relations"
                    required
                    error={errors.organizerName?.message}
                    {...register('organizerName')}
                  />
                  <Input
                    label="Maximum Event Capacity"
                    type="number"
                    min="1"
                    placeholder="Leave blank for unlimited"
                    hint="Optional overall seat limit across all ticket categories."
                    error={errors.maxCapacity?.message}
                    {...register('maxCapacity')}
                  />
                </div>

                <Textarea
                  label="Organizer Details / Bio"
                  placeholder="Share background on the host team or organization..."
                  rows={3}
                  error={errors.organizerBio?.message}
                  {...register('organizerBio')}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Public Contact Email"
                    type="email"
                    placeholder="support@acme.org"
                    required
                    error={errors.contactEmail?.message}
                    {...register('contactEmail')}
                  />
                  <Input
                    label="Public Contact Phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    required
                    error={errors.contactPhone?.message}
                    {...register('contactPhone')}
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                {mediaError && (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {mediaError}
                  </p>
                )}

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {/* Banner Upload */}
                  <div className="space-y-2.5">
                    <label className="block text-sm font-medium text-slate-700">
                      Event Banner Image
                    </label>
                    {activeBanner ? (
                      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                        <img
                          src={activeBanner}
                          alt="Event banner preview"
                          className="h-40 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => clearFile('banner')}
                          className="absolute right-2 top-2 rounded-lg bg-slate-900/70 p-1.5 text-white hover:bg-slate-900"
                          aria-label="Remove banner"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-sm text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/40">
                        <ImagePlus className="h-5 w-5 text-indigo-600" />
                        <span>Upload banner (16:9 recommended, max 5MB)</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFilePick('banner', e)}
                          className="hidden"
                        />
                      </label>
                    )}
                    <Input
                      placeholder="Or paste an image URL (https://...)"
                      {...register('bannerUrl')}
                    />
                  </div>

                  {/* Logo Upload */}
                  <div className="space-y-2.5">
                    <label className="block text-sm font-medium text-slate-700">
                      Event Logo / Badge
                    </label>
                    {activeLogo ? (
                      <div className="relative flex h-40 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <img
                          src={activeLogo}
                          alt="Event logo preview"
                          className="h-28 w-28 rounded-xl object-cover border border-slate-200 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => clearFile('logo')}
                          className="absolute right-2 top-2 rounded-lg bg-slate-900/70 p-1.5 text-white hover:bg-slate-900"
                          aria-label="Remove logo"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-sm text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/40">
                        <ImagePlus className="h-5 w-5 text-indigo-600" />
                        <span>Upload square event logo (max 5MB)</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFilePick('logo', e)}
                          className="hidden"
                        />
                      </label>
                    )}
                    <Input
                      placeholder="Or paste a logo URL (https://...)"
                      {...register('logoUrl')}
                    />
                  </div>
                </div>

                {/* Review Summary */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-900">
                      Event Summary Review
                    </h4>
                    <Badge variant="indigo">{values.category}</Badge>
                  </div>
                  <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-slate-500">Event Name</dt>
                      <dd className="font-medium text-slate-900">{values.title || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Date &amp; Time</dt>
                      <dd className="font-medium text-slate-900">
                        {values.eventDate || '—'} ({values.startTime} – {values.endTime})
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Format &amp; Venue</dt>
                      <dd className="font-medium text-slate-900 capitalize">
                        {values.mode} &middot; {values.venue || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Capacity Limit</dt>
                      <dd className="font-medium text-slate-900">
                        {values.maxCapacity ? `${values.maxCapacity} seats` : 'Unlimited'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 pt-5">
              <Button
                type="button"
                variant="secondary"
                onClick={handlePrev}
                disabled={step === 0 || isSubmitting}
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </Button>

              {step < STEPS.length - 1 ? (
                <Button type="button" onClick={handleNext}>
                  Continue
                  <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" isLoading={isSubmitting}>
                  {submitLabel}
                </Button>
              )}
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
};
