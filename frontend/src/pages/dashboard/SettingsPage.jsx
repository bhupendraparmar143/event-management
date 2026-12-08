import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { OrgProfileForm } from '../../features/auth/components/OrgProfileForm';

export const SettingsPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Organization Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Update your organization details and branding logo.
        </p>
      </div>

      <Card>
        <CardHeader
          title="General Information"
          description="Changes made here apply to your organization account."
        />
        <CardBody>
          <OrgProfileForm />
        </CardBody>
      </Card>
    </div>
  );
};
