import { AuthLayout } from '../../layouts/AuthLayout';
import { RegisterForm } from '../../features/auth/components/RegisterForm';

export const RegisterPage = () => {
  return (
    <AuthLayout
      title="Register your organization"
      subtitle="Set up your organization workspace in seconds and start hosting events."
    >
      <RegisterForm />
    </AuthLayout>
  );
};
