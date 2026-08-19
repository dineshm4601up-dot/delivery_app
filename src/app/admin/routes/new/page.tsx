import { PageHeader } from "@/components/shared/PageHeader";
import { RouteForm } from "@/components/routes/RouteForm";

export default function NewRoutePage() {
  return (
    <div className="space-y-6">
      <PageHeader title="New Route" description="Create a delivery route." />
      <RouteForm />
    </div>
  );
}
