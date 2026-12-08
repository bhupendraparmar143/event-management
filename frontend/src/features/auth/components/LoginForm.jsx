import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { loginSchema } from '../schemas/authSchemas';
import { authApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../../../constants/routes';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { extractApiErrorMessage, extractFieldErrors } from '../../../utils/error';

export const LoginForm = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuthSession } = useAuth();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: ''
    }
  });

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: ({ token, organization }) => {
      setAuthSession(token, organization);
      toast.success(`Welcome back, ${organization.name}`);
      const redirectTo = location.state?.from?.pathname || ROUTES.DASHBOARD;
      navigate(redirectTo, { replace: true });
    },
    onError: (err) => {
      const fieldErrors = extractFieldErrors(err);
      Object.entries(fieldErrors).forEach(([field, message]) => {
        setError(field, { type: 'server', message });
      });
      toast.error(extractApiErrorMessage(err));
    }
  });

  const onSubmit = (values) => {
    loginMutation.mutate(values);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <Input
        label="Organization Email"
        type="email"
        placeholder="events@acme.org"
        autoComplete="email"
        required
        error={errors.email?.message}
        {...register('email')}
      />

      <Input
        label="Password"
        type="password"
        placeholder="Enter your password"
        autoComplete="current-password"
        required
        error={errors.password?.message}
        {...register('password')}
      />

      <Button
        type="submit"
        className="w-full"
        size="lg"
        isLoading={loginMutation.isPending}
      >
        Sign in to Dashboard
      </Button>

      <p className="text-center text-sm text-slate-600">
        New organization?{' '}
        <Link
          to={ROUTES.REGISTER}
          className="font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Create an account
        </Link>
      </p>

      <p className="text-center text-xs text-slate-400">
        <Link to={ROUTES.ADMIN_LOGIN} className="hover:text-slate-600">
          Platform Admin Sign-in
        </Link>
      </p>
    </form>
  );
};
