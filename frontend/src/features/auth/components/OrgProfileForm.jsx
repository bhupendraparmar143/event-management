import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, ImagePlus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { updateProfileSchema } from '../schemas/authSchemas';
import { authApi } from '../api/authApi';
import { AUTH_QUERY_KEY, useAuth } from '../context/AuthContext';
import { Input } from '../../../components/ui/Input';
import { Textarea } from '../../../components/ui/Textarea';
import { Button } from '../../../components/ui/Button';
import { extractApiErrorMessage, extractFieldErrors } from '../../../utils/error';
import { resolveMediaUrl } from '../../../utils/media';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

export const OrgProfileForm = () => {
  const { organization } = useAuth();
  const queryClient = useQueryClient();
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [logoError, setLogoError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty }
  } = useForm({
    resolver: zodResolver(updateProfileSchema),
    values: {
      name: organization?.name || '',
      phone: organization?.phone || '',
      description: organization?.description || ''
    }
  });

  const updateMutation = useMutation({
    mutationFn: authApi.updateMe,
    onSuccess: (updatedOrg) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, updatedOrg);
      setLogoFile(null);
      if (logoPreview) {
        URL.revokeObjectURL(logoPreview);
        setLogoPreview('');
      }
      toast.success('Organization profile updated');
    },
    onError: (err) => {
      const fieldErrors = extractFieldErrors(err);
      Object.entries(fieldErrors).forEach(([field, message]) => {
        setError(field, { type: 'server', message });
      });
      toast.error(extractApiErrorMessage(err));
    }
  });

  const handleLogoChange = (event) => {
    const file = event.target.files?.[0];
    setLogoError('');
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setLogoError('Please upload a PNG, JPG, WebP, GIF, or SVG image.');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setLogoError('Logo file must be 5MB or smaller.');
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const clearSelectedLogo = () => {
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoFile(null);
    setLogoPreview('');
    setLogoError('');
  };

  const onSubmit = (values) => {
    if (logoFile) {
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('phone', values.phone);
      formData.append('description', values.description || '');
      formData.append('logo', logoFile);
      updateMutation.mutate(formData);
      return;
    }

    updateMutation.mutate(values);
  };

  const displayLogo = logoPreview || resolveMediaUrl(organization?.logoUrl);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {displayLogo ? (
          <img
            src={displayLogo}
            alt={organization?.name}
            className="h-16 w-16 rounded-xl border border-slate-200 object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-slate-200 bg-indigo-50 text-indigo-600">
            <Building2 className="h-7 w-7" />
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <ImagePlus className="h-3.5 w-3.5 text-indigo-600" />
              <span>Change Logo</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                className="hidden"
              />
            </label>
            {logoFile && (
              <button
                type="button"
                onClick={clearSelectedLogo}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" />
                Cancel new logo
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500">PNG, JPG, WebP, or SVG up to 5MB.</p>
          {logoError && <p className="text-xs font-medium text-rose-600">{logoError}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Organization Name"
          required
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label="Phone Number"
          required
          error={errors.phone?.message}
          {...register('phone')}
        />
      </div>

      <Input
        label="Email Address"
        value={organization?.email || ''}
        disabled
        hint="Organization email cannot be changed."
      />

      <Textarea
        label="Description"
        rows={4}
        error={errors.description?.message}
        {...register('description')}
      />

      <div className="flex justify-end">
        <Button
          type="submit"
          isLoading={updateMutation.isPending}
          disabled={!isDirty && !logoFile}
        >
          Save Changes
        </Button>
      </div>
    </form>
  );
};
