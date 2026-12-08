import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { ImagePlus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { registerSchema } from '../schemas/authSchemas';
import { authApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../../../constants/routes';
import { Input } from '../../../components/ui/Input';
import { Textarea } from '../../../components/ui/Textarea';
import { Button } from '../../../components/ui/Button';
import { extractApiErrorMessage, extractFieldErrors } from '../../../utils/error';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

export const RegisterForm = () => {
  const navigate = useNavigate();
  const { setAuthSession } = useAuth();
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [logoError, setLogoError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      description: ''
    }
  });

  const registerMutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: ({ token, organization }) => {
      setAuthSession(token, organization);
      toast.success('Organization account created successfully');
      navigate(ROUTES.DASHBOARD, { replace: true });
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

  const clearLogo = () => {
    if (logoPreview) {
      URL.revokeObjectURL(logoPreview);
    }
    setLogoFile(null);
    setLogoPreview('');
    setLogoError('');
  };

  const onSubmit = (values) => {
    if (logoFile) {
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('email', values.email);
      formData.append('phone', values.phone);
      formData.append('password', values.password);
      formData.append('description', values.description || '');
      formData.append('logo', logoFile);
      registerMutation.mutate(formData);
      return;
    }

    registerMutation.mutate({
      name: values.name,
      email: values.email,
      phone: values.phone,
      password: values.password,
      description: values.description || ''
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Input
        label="Organization Name"
        placeholder="Acme Tech Community"
        required
        error={errors.name?.message}
        {...register('name')}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Email Address"
          type="email"
          placeholder="hello@acme.org"
          autoComplete="email"
          required
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Phone Number"
          type="tel"
          placeholder="+91 98765 43210"
          autoComplete="tel"
          required
          error={errors.phone?.message}
          {...register('phone')}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Password"
          type="password"
          placeholder="Minimum 8 characters"
          autoComplete="new-password"
          required
          error={errors.password?.message}
          {...register('password')}
        />

        <Input
          label="Confirm Password"
          type="password"
          placeholder="Re-enter password"
          autoComplete="new-password"
          required
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
      </div>

      <Textarea
        label="Organization Description"
        placeholder="Briefly describe your organization and the events you host..."
        rows={3}
        error={errors.description?.message}
        {...register('description')}
      />

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-700">
          Organization Logo <span className="text-slate-400 font-normal">(optional)</span>
        </label>

        {logoPreview ? (
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-3">
              <img
                src={logoPreview}
                alt="Logo preview"
                className="h-12 w-12 rounded-lg border border-slate-200 bg-white object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800">
                  {logoFile?.name}
                </p>
                <p className="text-xs text-slate-500">
                  {Math.round((logoFile?.size || 0) / 1024)} KB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearLogo}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-700"
              aria-label="Remove logo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-4 text-sm text-slate-600 transition-colors hover:border-indigo-400 hover:bg-indigo-50/40">
            <ImagePlus className="h-4 w-4 text-indigo-600" />
            <span>Upload PNG, JPG, or SVG (max 5MB)</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleLogoChange}
              className="hidden"
            />
          </label>
        )}

        {logoError && <p className="text-xs font-medium text-rose-600">{logoError}</p>}
      </div>

      <Button
        type="submit"
        className="w-full"
        size="lg"
        isLoading={registerMutation.isPending}
      >
        Create Organization Account
      </Button>

      <p className="text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link
          to={ROUTES.LOGIN}
          className="font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
};
