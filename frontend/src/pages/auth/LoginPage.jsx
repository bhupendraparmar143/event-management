import { AuthLayout } from '../../layouts/AuthLayout';
import { LoginForm } from '../../features/auth/components/LoginForm';

export const LoginPage = () => {
  return (
    <AuthLayout
      title="Sign in to your organization"
      subtitle="Access your isolated event dashboard, landing page builder, and participant records."
    >
      <LoginForm />
    </AuthLayout>
  );
};
