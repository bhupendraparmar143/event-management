import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi, adminTokenStorage } from '../../features/admin/api/adminApi';
import { ROUTES } from '../../constants/routes';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { extractApiErrorMessage } from '../../utils/error';

export const AdminLoginPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const loginMutation = useMutation({
    mutationFn: adminApi.login,
    onSuccess: ({ token, admin }) => {
      adminTokenStorage.set(token);
      toast.success(`Signed in as ${admin.name}`);
      navigate(ROUTES.ADMIN_DASHBOARD, { replace: true });
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    loginMutation.mutate({ email, password });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Platform Admin Portal</h1>
            <p className="text-xs text-slate-500">
              Restricted governance &amp; moderation console
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            label="Admin Email"
            type="email"
            required
            placeholder="admin@eventflow.io"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label="Password"
            type="password"
            required
            placeholder="Enter admin password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Button
            type="submit"
            className="w-full"
            size="lg"
            isLoading={loginMutation.isPending}
          >
            Sign in as Platform Admin
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Looking for an organization workspace?{' '}
          <Link to={ROUTES.LOGIN} className="font-semibold text-indigo-600 hover:underline">
            Organization Login
          </Link>
        </p>
      </div>
    </div>
  );
};
